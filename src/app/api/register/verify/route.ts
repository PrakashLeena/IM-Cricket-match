import { clientIp, HttpError, json, rateLimit, route } from "@/lib/http";
import { otpVerify, teamRegistration } from "@/lib/validation";
import { consumeOtp } from "@/lib/services/otp";
import { createTeam, toTeamJSON } from "@/lib/services/teams";
import { signManageToken } from "@/lib/auth";
import { sendMail } from "@/lib/email/mailer";
import { registrationConfirmedEmail } from "@/lib/email/template";

/** Step 2: verify the code, save the team and send the confirmation email. */
export const POST = route(async (req: Request) => {
  rateLimit(`verify:${clientIp(req)}`, 20, 10 * 60 * 1000);
  const { email, code } = otpVerify.parse(await req.json());
  const payload = await consumeOtp(email, "register", code);
  const data = teamRegistration.safeParse(payload);
  if (!data.success || data.data.email !== email) throw new HttpError(400, "Registration data expired. Please submit the form again.");

  const team = await createTeam(data.data);
  try {
    await sendMail(email, registrationConfirmedEmail({ teamName: team.name, captainName: team.captainName, players: team.players }));
  } catch (err) {
    console.error("Confirmation email failed", err); // registration still succeeded
  }
  return json({ team: toTeamJSON(team, { private: true }), manageToken: await signManageToken(email) }, { status: 201 });
});
