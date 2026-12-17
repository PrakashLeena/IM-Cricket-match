import { json, LIVE_CACHE, route } from "@/lib/http";
import { getMatch } from "@/lib/services/matches";

export const GET = route(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const fresh = new URL(req.url).searchParams.has("fresh"); // admin console: never serve a cached copy
  return json({ match: await getMatch(id) }, { cache: fresh ? "no-store" : LIVE_CACHE });
});
