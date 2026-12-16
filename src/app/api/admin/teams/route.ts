import { json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { createTeam, listTeams, toTeamJSON } from "@/lib/services/teams";
import { teamRegistration } from "@/lib/validation";

export const GET = route(async (req: Request) => {
  await requireAdmin(req);
  return json({ teams: await listTeams({ status: "all", private: true }) });
});

/** Admins can add a team directly (no OTP). */
export const POST = route(async (req: Request) => {
  await requireAdmin(req);
  const data = teamRegistration.parse(await req.json());
  return json({ team: toTeamJSON(await createTeam(data), { private: true }) }, { status: 201 });
});
