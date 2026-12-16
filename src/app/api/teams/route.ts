import { connection } from "next/server";
import { json, route, SLOW_CACHE } from "@/lib/http";
import { listTeams } from "@/lib/services/teams";

/** Public team list (no contact details). Rejected teams are hidden. */
export const GET = route(async () => {
  await connection(); // always render at request time (never prerender at build)
  const teams = (await listTeams({ status: "all" })).filter((t) => t.status !== "rejected");
  return json({ teams }, { cache: SLOW_CACHE });
});
