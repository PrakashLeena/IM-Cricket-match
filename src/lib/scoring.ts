/**
 * Ball-by-ball scoring engine. Works on plain match objects (lean documents),
 * mutating them in place. Persistence is handled by lib/matchService.ts.
 *
 * Every derived number (strike rate, economy, overs, run rate, team fours/sixes)
 * is recalculated by `recomputeInnings` after any change, so the stored document
 * is always consistent whether updates come from the admin UI, Gemini or MCP.
 */
import { economy, oversFromBalls, ballsFromOvers, runRate, strikeRate } from "./cricket";
import type { BatterEntry, BowlerEntry, Innings, MatchJSON, Player } from "./types";
import type { DismissalKind } from "./site";

export class ScoringError extends Error {
  status = 400;
}

const fail = (msg: string): never => {
  throw new ScoringError(msg);
};

export type ExtraType = "none" | "wide" | "noball" | "bye" | "legbye";

export interface BallInput {
  /** Runs off the bat (normal / no-ball) or runs taken (bye / leg-bye / extra runs on a wide). */
  runs: number;
  extra?: ExtraType;
  /** Set false for 4 runs that were all run (not a boundary). Default: 4 and 6 are boundaries. */
  boundary?: boolean;
  wicket?: {
    kind: DismissalKind;
    /** Name of the batter who is out. Defaults to the striker. */
    playerOut?: string;
    fielder?: string;
  };
}

/** Match shape the engine needs: plain JSON plus squads for player-id lookup. */
export type EngineMatch = Omit<MatchJSON, "teamAInfo" | "teamBInfo"> & {
  squads?: Record<string, Player[]>;
  teamNames?: Record<string, string>;
};

const BOWLER_WICKETS: DismissalKind[] = ["bowled", "caught", "lbw", "stumped", "hit wicket"];
const same = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

export function blankInnings(battingTeam: string, bowlingTeam: string, maxWickets: number, target: number | null): Innings {
  return {
    battingTeam,
    bowlingTeam,
    runs: 0,
    wickets: 0,
    balls: 0,
    overs: "0",
    extras: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalty: 0 },
    fours: 0,
    sixes: 0,
    runRate: 0,
    batting: [],
    bowling: [],
    striker: null,
    nonStriker: null,
    currentBowler: null,
    lastOverBowler: null,
    thisOver: [],
    overRuns: 0,
    recentBalls: [],
    fallOfWickets: [],
    maxWickets,
    target,
    completed: false,
  };
}

export function current(m: EngineMatch): Innings {
  const inn = m.innings[m.currentInnings];
  if (!inn) fail("No innings in progress. Start an innings first.");
  return inn as Innings;
}

function findSquadPlayer(m: EngineMatch, teamId: string, name: string) {
  return m.squads?.[String(teamId)]?.find((p) => same(p.name, name));
}

export function ensureBatter(m: EngineMatch, inn: Innings, name: string): BatterEntry {
  const clean = name.trim();
  if (!clean) fail("Batter name is required.");
  let b = inn.batting.find((x) => same(x.name, clean));
  if (!b) {
    const p = findSquadPlayer(m, inn.battingTeam, clean);
    b = {
      playerId: p?._id ? String(p._id) : undefined,
      name: p?.name ?? clean,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissal: "not out",
      strikeRate: 0,
    };
    inn.batting.push(b);
  }
  return b;
}

export function ensureBowler(m: EngineMatch, inn: Innings, name: string): BowlerEntry {
  const clean = name.trim();
  if (!clean) fail("Bowler name is required.");
  let b = inn.bowling.find((x) => same(x.name, clean));
  if (!b) {
    const p = findSquadPlayer(m, inn.bowlingTeam, clean);
    b = {
      playerId: p?._id ? String(p._id) : undefined,
      name: p?.name ?? clean,
      balls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      wides: 0,
      noBalls: 0,
      overs: "0",
      economy: 0,
    };
    inn.bowling.push(b);
  }
  return b;
}

export function recomputeInnings(inn: Innings) {
  for (const b of inn.batting) b.strikeRate = strikeRate(b.runs, b.balls);
  for (const b of inn.bowling) {
    b.overs = oversFromBalls(b.balls);
    b.economy = economy(b.runs, b.balls);
  }
  inn.overs = oversFromBalls(inn.balls);
  inn.runRate = runRate(inn.runs, inn.balls);
  inn.fours = inn.batting.reduce((s, b) => s + (b.fours || 0), 0);
  inn.sixes = inn.batting.reduce((s, b) => s + (b.sixes || 0), 0);
}

/* ------------------------------------------------------------------ */
/* Innings lifecycle                                                   */
/* ------------------------------------------------------------------ */

export function startInnings(m: EngineMatch, battingTeam?: string) {
  if (m.status === "completed" || m.status === "abandoned") fail("Match is already finished.");
  const idx = m.innings.length;
  if (idx >= 2) fail("Both innings have already been started.");
  if (idx === 1 && !m.innings[0].completed) fail("End the first innings before starting the second.");

  const teamA = String(m.teamA);
  const teamB = String(m.teamB);
  let batting: string;
  if (idx === 1) {
    batting = m.innings[0].bowlingTeam;
  } else if (battingTeam) {
    batting = String(battingTeam);
  } else if (m.toss.winner && m.toss.decision) {
    batting = m.toss.decision === "bat" ? String(m.toss.winner) : String(m.toss.winner) === teamA ? teamB : teamA;
  } else {
    batting = teamA;
  }
  if (batting !== teamA && batting !== teamB) fail("Batting team must be one of the two match teams.");
  const bowling = batting === teamA ? teamB : teamA;
  const target = idx === 1 ? m.innings[0].runs + 1 : null;

  m.innings.push(blankInnings(batting, bowling, Math.max(1, (m.playersPerSide || 11) - 1), target));
  m.currentInnings = idx;
  m.status = "live";
  if (idx === 1) m.summary = ""; // the chase line is derived live from the target
  return m.innings[idx];
}

export function setCrease(m: EngineMatch, opts: { striker?: string | null; nonStriker?: string | null; bowler?: string | null; allowConsecutiveOvers?: boolean }) {
  const inn = current(m);
  if (inn.completed) fail("This innings is complete.");

  for (const key of ["striker", "nonStriker"] as const) {
    const name = opts[key];
    if (name === undefined) continue;
    if (name === null || name === "") {
      inn[key] = null;
      continue;
    }
    const b = ensureBatter(m, inn, name);
    if (b.isOut) fail(`${b.name} is already out.`);
    if (b.dismissal === "retired hurt") b.dismissal = "not out"; // returning batter
    inn[key] = b.name;
  }
  if (inn.striker && inn.nonStriker && same(inn.striker, inn.nonStriker)) fail("Striker and non-striker must be different players.");

  if (opts.bowler !== undefined) {
    if (!opts.bowler) inn.currentBowler = null;
    else {
      if (!opts.allowConsecutiveOvers && same(opts.bowler, inn.lastOverBowler) && inn.balls % 6 === 0 && inn.balls > 0)
        fail(`${opts.bowler} bowled the previous over and cannot bowl consecutive overs.`);
      const bw = ensureBowler(m, inn, opts.bowler);
      inn.currentBowler = bw.name;
    }
  }
  recomputeInnings(inn);
  return inn;
}

export function swapStrike(m: EngineMatch) {
  const inn = current(m);
  [inn.striker, inn.nonStriker] = [inn.nonStriker, inn.striker];
}

function dismissalText(kind: DismissalKind, bowler: string, fielder?: string) {
  switch (kind) {
    case "bowled":
      return `b ${bowler}`;
    case "caught":
      return fielder && !same(fielder, bowler) ? `c ${fielder} b ${bowler}` : `c & b ${bowler}`;
    case "lbw":
      return `lbw b ${bowler}`;
    case "stumped":
      return `st ${fielder || "†"} b ${bowler}`;
    case "hit wicket":
      return `hit wicket b ${bowler}`;
    case "run out":
      return fielder ? `run out (${fielder})` : "run out";
    case "retired hurt":
      return "retired hurt";
  }
}

export function recordBall(m: EngineMatch, input: BallInput) {
  if (m.status === "completed" || m.status === "abandoned") fail("Match is already finished.");
  const inn = current(m);
  if (inn.completed) fail("This innings is complete. Start the next innings.");
  if (!inn.striker) fail("Select the striker first.");
  if (!inn.nonStriker) fail("Select the non-striker first.");
  if (!inn.currentBowler) fail("Select the bowler for this over first.");

  const extra: ExtraType = input.extra ?? "none";
  const runs = Math.max(0, Math.min(7, Math.floor(Number(input.runs) || 0)));
  const striker = ensureBatter(m, inn, inn.striker!);
  const bowler = ensureBowler(m, inn, inn.currentBowler!);
  const isBoundary = input.boundary !== false && (runs === 4 || runs === 6);

  let legal = true;
  let label = "";
  let ranBetween = 0; // runs physically run, decides strike rotation

  switch (extra) {
    case "wide": {
      legal = false;
      const total = 1 + runs;
      inn.runs += total;
      inn.extras.wides += total;
      bowler.runs += total;
      bowler.wides += 1;
      inn.overRuns += total;
      ranBetween = runs === 4 ? 0 : runs;
      label = total === 1 ? "wd" : `${total}wd`;
      break;
    }
    case "noball": {
      legal = false;
      inn.runs += 1 + runs;
      inn.extras.noBalls += 1;
      bowler.runs += 1 + runs;
      bowler.noBalls += 1;
      inn.overRuns += 1 + runs;
      striker.runs += runs;
      striker.balls += 1; // a no-ball counts as a ball faced
      if (isBoundary && runs === 4) striker.fours += 1;
      if (isBoundary && runs === 6) striker.sixes += 1;
      ranBetween = isBoundary ? 0 : runs;
      label = runs ? `nb${runs}` : "nb";
      break;
    }
    case "bye":
    case "legbye": {
      inn.runs += runs;
      if (extra === "bye") inn.extras.byes += runs;
      else inn.extras.legByes += runs;
      striker.balls += 1;
      bowler.balls += 1;
      ranBetween = runs === 4 ? 0 : runs;
      label = `${runs}${extra === "bye" ? "b" : "lb"}`;
      break;
    }
    default: {
      inn.runs += runs;
      striker.runs += runs;
      striker.balls += 1;
      bowler.runs += runs;
      bowler.balls += 1;
      inn.overRuns += runs;
      if (isBoundary && runs === 4) striker.fours += 1;
      if (isBoundary && runs === 6) striker.sixes += 1;
      ranBetween = isBoundary ? 0 : runs;
      label = String(runs);
    }
  }
  if (legal) inn.balls += 1;

  if (ranBetween % 2 === 1) swapStrike(m);

  // Wicket
  if (input.wicket) {
    const kind = input.wicket.kind;
    const outName = input.wicket.playerOut || striker.name;
    const outBatter = inn.batting.find((b) => same(b.name, outName));
    if (!outBatter) fail(`${outName} is not batting.`);
    if (!same(outBatter!.name, inn.striker) && !same(outBatter!.name, inn.nonStriker)) fail(`${outName} is not at the crease.`);
    if ((extra === "wide" || extra === "noball") && !["run out", "stumped", "retired hurt"].includes(kind) && !(extra === "wide" && kind === "hit wicket"))
      fail(`A batter cannot be out ${kind} off a ${extra === "wide" ? "wide" : "no-ball"}.`);

    outBatter!.dismissal = dismissalText(kind, bowler.name, input.wicket.fielder);
    if (kind === "retired hurt") {
      outBatter!.isOut = false;
    } else {
      outBatter!.isOut = true;
      inn.wickets += 1;
      if (BOWLER_WICKETS.includes(kind)) bowler.wickets += 1;
      inn.fallOfWickets.push({ wicket: inn.wickets, score: inn.runs, batter: outBatter!.name, over: oversFromBalls(inn.balls) });
      label = label === "0" ? "W" : `${label}+W`;
    }
    if (same(inn.striker, outBatter!.name)) inn.striker = null;
    else inn.nonStriker = null;
  }

  inn.thisOver.push(label);
  inn.recentBalls.push(label);
  if (inn.recentBalls.length > 24) inn.recentBalls = inn.recentBalls.slice(-24);

  // End of over
  if (legal && inn.balls % 6 === 0) {
    const legalInOver = inn.thisOver.filter((l) => !/wd|nb/.test(l)).length;
    if (inn.overRuns === 0 && legalInOver >= 6) bowler.maidens += 1;
    swapStrike(m);
    inn.lastOverBowler = bowler.name;
    inn.currentBowler = null;
    inn.thisOver = [];
    inn.overRuns = 0;
  }

  recomputeInnings(inn);
  checkInningsEnd(m);
  return inn;
}

function checkInningsEnd(m: EngineMatch) {
  const inn = current(m);
  const overLimit = m.oversPerInnings * 6;
  const chased = inn.target != null && inn.runs >= inn.target;
  if (inn.wickets >= inn.maxWickets || inn.balls >= overLimit || chased) endInnings(m);
}

export function endInnings(m: EngineMatch) {
  const inn = current(m);
  inn.completed = true;
  inn.striker = null;
  inn.nonStriker = null;
  inn.currentBowler = null;
  inn.thisOver = [];
  recomputeInnings(inn);
  if (m.currentInnings === 0) {
    m.status = "innings_break";
    m.summary = `Innings break — target ${inn.runs + 1}`;
  } else {
    finalizeResult(m, m.teamNames);
  }
}

export function finalizeResult(m: EngineMatch, teamNames?: Record<string, string>) {
  const [i1, i2] = m.innings;
  m.status = "completed";
  if (!i1 || !i2) {
    m.result = m.result || "Match completed";
    return;
  }
  const name = (id: string) => teamNames?.[String(id)] ?? "Team";
  if (i2.runs >= (i2.target ?? Infinity)) {
    const w = i2.maxWickets - i2.wickets;
    m.winner = i2.battingTeam;
    m.result = `${name(i2.battingTeam)} won by ${w} wicket${w === 1 ? "" : "s"}`;
  } else if (i2.runs === i1.runs) {
    m.winner = null;
    m.result = "Match tied";
  } else {
    const r = i1.runs - i2.runs;
    m.winner = i1.battingTeam;
    m.result = `${name(i1.battingTeam)} won by ${r} run${r === 1 ? "" : "s"}`;
  }
}

/* ------------------------------------------------------------------ */
/* Manual / absolute updates (used by MCP `update_live_score`)         */
/* ------------------------------------------------------------------ */

export interface ManualUpdate {
  innings?: number;
  team?: { runs?: number; wickets?: number; overs?: number | string; extras?: Partial<Innings["extras"]> };
  batters?: Array<{ name: string; runs?: number; balls?: number; fours?: number; sixes?: number; isOut?: boolean; dismissal?: string }>;
  bowlers?: Array<{ name: string; overs?: number | string; maidens?: number; runs?: number; wickets?: number; wides?: number; noBalls?: number }>;
  striker?: string | null;
  nonStriker?: string | null;
  currentBowler?: string | null;
  completed?: boolean;
}

export function applyManualUpdate(m: EngineMatch, u: ManualUpdate) {
  const idx = u.innings ?? m.currentInnings;
  const inn = m.innings[idx];
  if (!inn) fail(`Innings ${idx + 1} has not started.`);

  if (u.team) {
    if (u.team.runs != null) inn.runs = Math.max(0, u.team.runs);
    if (u.team.wickets != null) inn.wickets = Math.max(0, Math.min(10, u.team.wickets));
    if (u.team.overs != null) inn.balls = ballsFromOvers(u.team.overs);
    if (u.team.extras) Object.assign(inn.extras, u.team.extras);
  }
  for (const b of u.batters ?? []) {
    const e = ensureBatter(m, inn, b.name);
    for (const k of ["runs", "balls", "fours", "sixes"] as const) if (b[k] != null) e[k] = Math.max(0, b[k]!);
    if (b.isOut != null) e.isOut = b.isOut;
    if (b.dismissal != null) e.dismissal = b.dismissal;
    else if (b.isOut === false) e.dismissal = "not out";
  }
  for (const b of u.bowlers ?? []) {
    const e = ensureBowler(m, inn, b.name);
    if (b.overs != null) e.balls = ballsFromOvers(b.overs);
    for (const k of ["maidens", "runs", "wickets", "wides", "noBalls"] as const) if (b[k] != null) e[k] = Math.max(0, b[k]!);
  }
  if (idx === m.currentInnings) {
    if (u.striker !== undefined || u.nonStriker !== undefined || u.currentBowler !== undefined)
      setCrease(m, { striker: u.striker, nonStriker: u.nonStriker, bowler: u.currentBowler, allowConsecutiveOvers: true });
  }
  recomputeInnings(inn);
  if (u.completed === true && !inn.completed && idx === m.currentInnings) endInnings(m);
  if (u.completed === false) inn.completed = false;
  if (m.status === "scheduled") m.status = "live";
  return inn;
}
