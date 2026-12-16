import { dbConnect } from "@/lib/db";
import { clientIp, HttpError, json, rateLimit, route } from "@/lib/http";
import { emailOnly } from "@/lib/validation";
import { issueOtp } from "@/lib/services/otp";
import { Team } from "@/models/Team";

export const POST = route(async (req: Request) => {
  rateLimit(`otp:${clientIp(req)}`, 8, 10 * 60 * 1000);
  const { email } = emailOnly.parse(await req.json());
  await dbConnect();
  const team = await Team.findOne({ email }, { captainName: 1 }).lean();
  if (!team) throw new HttpError(404, "No team is registered with this email.");
  return json(await issueOtp(email, "manage", { name: team.captainName }));
});
