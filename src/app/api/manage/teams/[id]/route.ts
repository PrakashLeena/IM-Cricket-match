import { HttpError, json, route } from "@/lib/http";
import { requireCaptainOrAdmin } from "@/lib/auth";
import { deleteTeam, getTeam, toTeamJSON, updateTeam } from "@/lib/services/teams";
import { teamUpdate } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function authorize(req: Request, id: string) {
  const who = await requireCaptainOrAdmin(req);
  const team = await getTeam(id);
  if (!who.isAdmin && team.email !== who.email) throw new HttpError(403, "You can only manage your own team.");
  return who;
}

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  await authorize(req, id);
  const patch = teamUpdate.parse(await req.json());
  return json({ team: toTeamJSON(await updateTeam(id, patch), { private: true }) });
});

export const DELETE = route(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const who = await authorize(req, id);
  return json(await deleteTeam(id, { force: who.isAdmin }));
});
