import { json, route } from "@/lib/http";
import { tournamentStats } from "@/lib/services/stats";

export const GET = route(async (req: Request) => {
  const url = new URL(req.url);
  const minBalls = Number(url.searchParams.get("minBalls") ?? 10);
  const stats = await tournamentStats({ minBalls: Number.isFinite(minBalls) ? minBalls : 10, limit: 10 });
  return json(stats, { cache: "public, s-maxage=15, stale-while-revalidate=60" });
});
