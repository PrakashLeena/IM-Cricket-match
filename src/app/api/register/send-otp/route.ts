import { clientIp, HttpError, json, rateLimit, route } from "@/lib/http";
import { emailOnly, teamRegistration } from "@/lib/validation";
import { findTeamByName, findTeamsByEmail } from "@/lib/services/teams";
import { issueOtp } from "@/lib/services/otp";

/**
 * Step 1: email a 6-digit code to the captain.
 * - If the email already owns a team, the code unlocks the "Edit team" screen instead of a new registration
 *   (works with just `{ email, editOnly: true }` or with the full form).
 */
export const POST = route(async (req: Request) => {
  rateLimit(`otp:${clientIp(req)}`, 8, 10 * 60 * 1000);
  const body = await req.json();
  if (body?.editOnly) {
    const { email } = emailOnly.parse(body);
    const teams = await findTeamsByEmail(email);
    if (!teams.length) throw new HttpError(404, "No team is registered with this email. Use the registration form instead.");
    const r = await issueOtp(email, "register", { payload: { edit: true }, name: teams[0].captainName });
    return json({ ...r, existing: true });
  }
  const data = teamRegistration.parse(body);
  const owned = await findTeamsByEmail(data.email);
  if (owned.length) {
    const r = await issueOtp(data.email, "register", { payload: { edit: true }, name: owned[0].captainName });
    return json({ ...r, existing: true });
  }
  if (await findTeamByName(data.name)) throw new HttpError(409, "A team with this name is already registered.");
  const r = await issueOtp(data.email, "register", { payload: data, name: data.captainName });
  return json({ ...r, existing: false });
});
