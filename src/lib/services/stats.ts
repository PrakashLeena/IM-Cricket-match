import { dbConnect } from "../db";
import { Match, type MatchDoc } from "@/models/Match";
import { Team, type TeamDoc } from "@/models/Team";
import { economy, oversFromBalls, round2, strikeRate } from "../cricket";
import type { LeaderRow, TournamentStats } from "../types";

interface Bat { name: string; teamId: string; runs: number; balls: number; fours: number; sixes: number; inns: number; outs: number; hs: number }
interface Bowl { name: string; teamId: string; balls: number; runs: number; wickets: number }

const key = (teamId: string, playerId: string | undefined, name: string) => `${teamId}:${playerId || name.toLowerCase()}`;

/** Aggregates every live/completed innings into tournament leaderboards. */
export async function tournamentStats(opts: { minBalls?: number; limit?: number } = {}): Promise<TournamentStats> {
  await dbConnect();
  const minBalls = Math.max(0, opts.minBalls ?? 10);
  const limit = Math.min(50, opts.limit ?? 10);

  const [matches, teams] = await Promise.all([
    Match.find({ status: { $in: ["live", "innings_break", "completed"] } }, { innings: 1 }).lean<MatchDoc[]>(),
    Team.find({}, { name: 1 }).lean<Pick<TeamDoc, "_id" | "name">[]>(),
  ]);
  const teamNames = new Map(teams.map((t) => [String(t._id), t.name]));

  const bats = new Map<string, Bat>();
  const bowls = new Map<string, Bowl>();
  const teamBound = new Map<string, { fours: number; sixes: number }>();

  for (const m of matches) {
    for (const inn of m.innings || []) {
      const bt = String(inn.battingTeam);
      const wt = String(inn.bowlingTeam);
      const tb = teamBound.get(bt) ?? { fours: 0, sixes: 0 };
      for (const b of inn.batting || []) {
        const k = key(bt, b.playerId, b.name);
        const s = bats.get(k) ?? { name: b.name, teamId: bt, runs: 0, balls: 0, fours: 0, sixes: 0, inns: 0, outs: 0, hs: 0 };
        s.runs += b.runs;
        s.balls += b.balls;
        s.fours += b.fours;
        s.sixes += b.sixes;
        s.inns += 1;
        s.outs += b.isOut ? 1 : 0;
        s.hs = Math.max(s.hs, b.runs);
        bats.set(k, s);
        tb.fours += b.fours;
        tb.sixes += b.sixes;
      }
      teamBound.set(bt, tb);
      for (const b of inn.bowling || []) {
        const k = key(wt, b.playerId, b.name);
        const s = bowls.get(k) ?? { name: b.name, teamId: wt, balls: 0, runs: 0, wickets: 0 };
        s.balls += b.balls;
        s.runs += b.runs;
        s.wickets += b.wickets;
        bowls.set(k, s);
      }
    }
  }

  const team = (id: string) => teamNames.get(id) ?? "—";
  const batRows = [...bats.entries()];
  const bowlRows = [...bowls.entries()];
  const top = <T,>(rows: [string, T][], val: (x: T) => number, sub: (x: T) => string, filter: (x: T) => boolean = () => true, asc = false) =>
    rows
      .filter(([, x]) => filter(x) && val(x) > 0)
      .sort((a, b) => (asc ? val(a[1]) - val(b[1]) : val(b[1]) - val(a[1])))
      .slice(0, limit)
      .map(([k, x]): LeaderRow => {
        const r = x as unknown as { name: string; teamId: string };
        return { key: k, name: r.name, teamId: r.teamId, team: team(r.teamId), value: round2(val(x)), sub: sub(x) };
      });

  const teamRows = [...teamBound.entries()];
  const teamTop = (field: "fours" | "sixes") =>
    teamRows
      .filter(([, v]) => v[field] > 0)
      .sort((a, b) => b[1][field] - a[1][field])
      .slice(0, limit)
      .map(([id, v]): LeaderRow => ({ key: id, name: team(id), team: team(id), teamId: id, value: v[field], sub: `${v.fours} fours · ${v.sixes} sixes` }));

  return {
    topRuns: top(batRows, (x) => x.runs, (x) => `${x.inns} inns · HS ${x.hs} · SR ${strikeRate(x.runs, x.balls)}`),
    topWickets: top(bowlRows, (x) => x.wickets, (x) => `${oversFromBalls(x.balls)} ov · ${x.runs} runs · Econ ${economy(x.runs, x.balls)}`),
    highestStrikeRate: top(batRows, (x) => strikeRate(x.runs, x.balls), (x) => `${x.runs} runs off ${x.balls} balls`, (x) => x.balls >= minBalls),
    mostSixes: top(batRows, (x) => x.sixes, (x) => `${x.runs} runs · ${x.balls} balls`),
    mostFours: top(batRows, (x) => x.fours, (x) => `${x.runs} runs · ${x.balls} balls`),
    teamSixes: teamTop("sixes"),
    teamFours: teamTop("fours"),
    bestEconomy: top(bowlRows, (x) => economy(x.runs, x.balls), (x) => `${oversFromBalls(x.balls)} ov · ${x.wickets} wkts`, (x) => x.balls >= 12, true),
    minBalls,
    matchesCounted: matches.length,
  };
}
