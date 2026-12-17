import { json, LIVE_CACHE, route } from "@/lib/http";
import { listMatches } from "@/lib/services/matches";

/** ?status=live|upcoming|finished|scheduled|completed  &team=<id> */
export const GET = route(async (req: Request) => {
  const url = new URL(req.url);
  const status = url.searchParams.get("status") || undefined;
  const teamId = url.searchParams.get("team") || undefined;
  const fresh = url.searchParams.has("fresh");
  const matches = await listMatches({ status: status as never, teamId });
  return json({ matches }, { cache: fresh ? "no-store" : LIVE_CACHE });
});
