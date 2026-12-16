import { json, route } from "@/lib/http";
import { requireCaptainOrAdmin } from "@/lib/auth";
import { listTeams } from "@/lib/services/teams";

/** Teams the signed-in captain owns (admins see every team). */
export const GET = route(async (req: Request) => {
  const who = await requireCaptainOrAdmin(req);
  const teams = await listTeams({ status: "all", private: true });
  return json({ email: who.email, isAdmin: who.isAdmin, teams: who.isAdmin ? teams : teams.filter((t) => t.email === who.email) });
});
