import { dbConnect } from "../db";
import { HttpError } from "../http";
import { Otp } from "@/models/Otp";
import { generateOtp, hashOtp, otpMatches } from "../auth";
import { otpEmail } from "../email/template";
import { sendMail } from "../email/mailer";

const TTL_MIN = 10;
const COOLDOWN_SEC = 60;
const MAX_ATTEMPTS = 5;
const MAX_PER_HOUR = 6;

/** Issues a fresh code (replacing older ones) and emails it. Cooldowns are DB-backed so they hold across serverless instances. */
export async function issueOtp(email: string, purpose: "register" | "manage", opts: { payload?: unknown; name?: string } = {}) {
  await dbConnect();
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await Otp.find({ email, purpose, createdAt: { $gte: since } }).sort({ createdAt: -1 }).limit(MAX_PER_HOUR).lean();
  if (recent[0] && Date.now() - new Date(recent[0].createdAt).getTime() < COOLDOWN_SEC * 1000) {
    const wait = Math.ceil((COOLDOWN_SEC * 1000 - (Date.now() - new Date(recent[0].createdAt).getTime())) / 1000);
    throw new HttpError(429, `Please wait ${wait}s before requesting another code.`);
  }
  if (recent.length >= MAX_PER_HOUR) throw new HttpError(429, "Too many codes requested. Try again in an hour.");

  const code = generateOtp();
  // Keep old rows (they hold no usable code once superseded) for the hourly limit, but invalidate them.
  await Otp.updateMany({ email, purpose }, { $set: { codeHash: "used", attempts: MAX_ATTEMPTS } });
  await Otp.create({
    email,
    purpose,
    codeHash: hashOtp(email, code),
    payload: opts.payload,
    expiresAt: new Date(Date.now() + TTL_MIN * 60 * 1000),
  });

  try {
    await sendMail(email, otpEmail({ code, purpose, captainName: opts.name, minutes: TTL_MIN }));
  } catch (err) {
    console.error("OTP email failed", err);
    throw new HttpError(502, "We couldn't send the email. Check the address and try again.");
  }
  return { sent: true, expiresInMinutes: TTL_MIN, resendAfterSeconds: COOLDOWN_SEC };
}

/** Verifies and consumes the latest code. Returns the stored payload. */
export async function consumeOtp(email: string, purpose: "register" | "manage", code: string) {
  await dbConnect();
  const otp = await Otp.findOne({ email, purpose, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
  if (!otp || otp.codeHash === "used") throw new HttpError(400, "This code has expired. Request a new one.");
  if (otp.attempts >= MAX_ATTEMPTS) throw new HttpError(429, "Too many wrong attempts. Request a new code.");
  if (!otpMatches(otp.codeHash, email, code)) {
    otp.attempts += 1;
    await otp.save();
    const left = MAX_ATTEMPTS - otp.attempts;
    throw new HttpError(400, left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.` : "Too many wrong attempts. Request a new code.");
  }
  otp.codeHash = "used";
  otp.attempts = MAX_ATTEMPTS;
  await otp.save();
  return otp.payload;
}
