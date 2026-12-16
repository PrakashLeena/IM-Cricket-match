import { json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { deleteMatch, updateMatch } from "@/lib/services/matches";
import { matchUpdate } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  await requireAdmin(req);
  const { id } = await ctx.params;
  return json({ match: await updateMatch(id, matchUpdate.parse(await req.json())) });
});

export const DELETE = route(async (req: Request, ctx: Ctx) => {
  await requireAdmin(req);
  const { id } = await ctx.params;
  return json(await deleteMatch(id));
});
