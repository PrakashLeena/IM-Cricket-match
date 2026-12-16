import { clientIp, HttpError, json, rateLimit, route } from "@/lib/http";
import { teamRegistration } from "@/lib/validation";
import { findTeamByName } from "@/lib/services/teams";
import { issueOtp } from "@/lib/services/otp";

/** Step 1: validate the registration and email a 6-digit code to the captain. */
export const POST = route(async (req: Request) => {
  rateLimit(`otp:${clientIp(req)}`, 8, 10 * 60 * 1000);
  const data = teamRegistration.parse(await req.json());
  if (await findTeamByName(data.name)) throw new HttpError(409, "A team with this name is already registered.");
  const r = await issueOtp(data.email, "register", { payload: data, name: data.captainName });
  return json(r);
});
