import { json, route } from "@/lib/http";
import { requireAdmin } from "@/lib/auth";
import { applyScoreAction } from "@/lib/services/matches";
import { scoreAction } from "@/lib/validation";

/** Ball-by-ball scoring endpoint used by the admin scoring console. */
export const POST = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  await requireAdmin(req);
  const { id } = await ctx.params;
  const action = scoreAction.parse(await req.json());
  return json({ match: await applyScoreAction(id, action) });
});
