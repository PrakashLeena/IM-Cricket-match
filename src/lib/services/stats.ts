import { dbConnect } from "../db";
import { Match, type MatchDoc } from "@/models/Match";
import { Team, type TeamDoc } from "@/models/Team";
import { economy, oversFromBalls, round2, strikeRate } from "../cricket";
import type { LeaderRow, StandingRow, TournamentStats } from "../types";

interface Bat { name: string; teamId: string; runs: number; balls: number; fours: number; sixes: number; inns: number; outs: number; hs: number }
interface Bowl { name: string; teamId: string; balls: number; runs: number; wickets: number }

const key = (teamId: string, playerId: string | undefined, name: string) => `${teamId}:${playerId || name.toLowerCase()}`;

/** Aggregates every live/completed innings into tournament leaderboards. */
export async function tournamentStats(opts: { minBalls?: number; limit?: number } = {}): Promise<TournamentStats> {
  await dbConnect();
  const minBalls = Math.max(0, opts.minBalls ?? 10);
  const limit = Math.min(50, opts.limit ?? 10);

  const [matches, teams] = await Promise.all([
    Match.find(
      { status: { $in: ["live", "innings_break", "completed", "abandoned"] } },
      { innings: 1, status: 1, winner: 1, teamA: 1, teamB: 1, oversPerInnings: 1 }
    ).lean<MatchDoc[]>(),
    Team.find({ status: { $ne: "rejected" } }, { name: 1, shortName: 1, status: 1 }).lean<Pick<TeamDoc, "_id" | "name" | "shortName" | "status">[]>(),
  ]);
  const teamNames = new Map(teams.map((t) => [String(t._id), t.name]));

  const bats = new Map<string, Bat>();
  const bowls = new Map<string, Bowl>();
  const teamBound = new Map<string, { fours: number; sixes: number }>();

  for (const m of matches) {
    if (m.status === "abandoned") continue; // counted in standings only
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
    standings: computeStandings(matches, teams),
    topRuns: top(batRows, (x) => x.runs, (x) => `${x.inns} inns · HS ${x.hs} · SR ${strikeRate(x.runs, x.balls)}`),
    topWickets: top(bowlRows, (x) => x.wickets, (x) => `${oversFromBalls(x.balls)} ov · ${x.runs} runs · Econ ${economy(x.runs, x.balls)}`),
    highestStrikeRate: top(batRows, (x) => strikeRate(x.runs, x.balls), (x) => `${x.runs} runs off ${x.balls} balls`, (x) => x.balls >= minBalls),
    mostSixes: top(batRows, (x) => x.sixes, (x) => `${x.runs} runs · ${x.balls} balls`),
    mostFours: top(batRows, (x) => x.fours, (x) => `${x.runs} runs · ${x.balls} balls`),
    teamSixes: teamTop("sixes"),
    teamFours: teamTop("fours"),
    bestEconomy: top(bowlRows, (x) => economy(x.runs, x.balls), (x) => `${oversFromBalls(x.balls)} ov · ${x.wickets} wkts`, (x) => x.balls >= 12, true),
    minBalls,
    matchesCounted: matches.filter((m) => m.status !== "abandoned").length,
  };
}

/**
 * Points table: win 2, tie / no result 1, loss 0. Sorted by points, then net run rate.
 * NRR = runs scored per over faced − runs conceded per over bowled; a side bowled out
 * is charged its full quota of overs (standard ICC method).
 */
function computeStandings(matches: MatchDoc[], teams: Pick<TeamDoc, "_id" | "name" | "shortName">[]): StandingRow[] {
  type Acc = StandingRow & { rf: number; bf: number; ra: number; bb: number };
  const table = new Map<string, Acc>();
  const row = (id: string): Acc => {
    let r = table.get(id);
    if (!r) {
      const t = teams.find((x) => String(x._id) === id);
      r = { teamId: id, team: t?.name ?? "—", shortName: t?.shortName || undefined, played: 0, won: 0, lost: 0, tied: 0, noResult: 0, points: 0, nrr: 0, rf: 0, bf: 0, ra: 0, bb: 0 };
      table.set(id, r);
    }
    return r;
  };
  for (const t of teams) row(String(t._id));

  for (const m of matches) {
    if (m.status !== "completed" && m.status !== "abandoned") continue;
    const a = row(String(m.teamA));
    const b = row(String(m.teamB));
    a.played += 1;
    b.played += 1;
    const [i1, i2] = m.innings || [];
    if (m.status === "abandoned" || !i1 || !i2) {
      a.noResult += 1;
      b.noResult += 1;
      a.points += 1;
      b.points += 1;
      continue;
    }
    if (m.winner) {
      const w = String(m.winner) === a.teamId ? a : b;
      const l = w === a ? b : a;
      w.won += 1;
      w.points += 2;
      l.lost += 1;
    } else {
      a.tied += 1;
      b.tied += 1;
      a.points += 1;
      b.points += 1;
    }
    const quota = (m.oversPerInnings || 0) * 6;
    for (const inn of [i1, i2]) {
      const bat = row(String(inn.battingTeam));
      const bowl = row(String(inn.bowlingTeam));
      const balls = inn.wickets >= (inn.maxWickets || 10) && quota ? quota : inn.balls;
      bat.rf += inn.runs;
      bat.bf += balls;
      bowl.ra += inn.runs;
      bowl.bb += balls;
    }
  }

  return [...table.values()]
    .map(({ rf, bf, ra, bb, ...r }) => ({ ...r, nrr: Math.round(((bf ? (rf / bf) * 6 : 0) - (bb ? (ra / bb) * 6 : 0)) * 1000) / 1000 }))
    .sort((x, y) => y.points - x.points || y.nrr - x.nrr || y.won - x.won || x.team.localeCompare(y.team));
}
