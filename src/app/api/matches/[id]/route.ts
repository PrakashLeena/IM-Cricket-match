import { json, LIVE_CACHE, route } from "@/lib/http";
import { getMatch } from "@/lib/services/matches";

export const GET = route(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  return json({ match: await getMatch(id) }, { cache: LIVE_CACHE });
});
