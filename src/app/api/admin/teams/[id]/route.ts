import { json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { deleteTeam, toTeamJSON, updateTeam } from "@/lib/services/teams";
import { adminTeamUpdate } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  await requireAdmin(req);
  const { id } = await ctx.params;
  const patch = adminTeamUpdate.parse(await req.json());
  return json({ team: toTeamJSON(await updateTeam(id, patch), { private: true }) });
});

export const DELETE = route(async (req: Request, ctx: Ctx) => {
  await requireAdmin(req);
  const { id } = await ctx.params;
  return json(await deleteTeam(id, { force: true }));
});
