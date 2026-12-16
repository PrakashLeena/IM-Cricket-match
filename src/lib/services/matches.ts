import { dbConnect } from "../db";
import { HttpError } from "../http";
import { Match, type MatchDoc } from "@/models/Match";
import { Team, type TeamDoc } from "@/models/Team";
import type { MatchJSON, Player } from "../types";
import type { MatchStatus } from "../site";
import { site } from "../site";
import {
  applyManualUpdate,
  endInnings,
  finalizeResult,
  recordBall,
  setCrease,
  startInnings,
  swapStrike,
  type EngineMatch,
} from "../scoring";
import type { ScoreAction } from "../validation";
import type { z } from "zod";
import type { matchCreate, matchUpdate } from "../validation";

type TeamLite = Pick<TeamDoc, "_id" | "name" | "shortName" | "players">;

function teamInfo(t?: TeamLite | null) {
  if (!t) return { _id: "", name: "Deleted team", players: [] as Player[] };
  return {
    _id: String(t._id),
    name: t.name,
    shortName: t.shortName || undefined,
    players: (t.players || []).map((p) => ({ _id: String((p as { _id?: unknown })._id), name: p.name, role: p.role as Player["role"] })),
  };
}

export function toMatchJSON(m: MatchDoc, teams: Map<string, TeamLite>): MatchJSON {
  return {
    _id: String(m._id),
    title: m.title,
    teamA: String(m.teamA),
    teamB: String(m.teamB),
    teamAInfo: teamInfo(teams.get(String(m.teamA))),
    teamBInfo: teamInfo(teams.get(String(m.teamB))),
    venue: m.venue,
    startTime: new Date(m.startTime).toISOString(),
    oversPerInnings: m.oversPerInnings,
    playersPerSide: m.playersPerSide,
    status: m.status,
    toss: { winner: m.toss?.winner ? String(m.toss.winner) : null, decision: m.toss?.decision ?? null },
    innings: (m.innings || []).map((i) => ({ ...i, battingTeam: String(i.battingTeam), bowlingTeam: String(i.bowlingTeam) })),
    currentInnings: m.currentInnings,
    result: m.result,
    winner: m.winner ? String(m.winner) : null,
    summary: m.summary,
    updatedAt: (m as { updatedAt?: Date }).updatedAt?.toISOString(),
    createdAt: (m as { createdAt?: Date }).createdAt?.toISOString(),
  };
}

async function teamMap(matches: MatchDoc[]) {
  const ids = new Set<string>();
  for (const m of matches) {
    ids.add(String(m.teamA));
    ids.add(String(m.teamB));
  }
  const teams = await Team.find({ _id: { $in: [...ids] } }, { name: 1, shortName: 1, players: 1 }).lean<TeamLite[]>();
  return new Map(teams.map((t) => [String(t._id), t]));
}

export async function listMatches(opts: { status?: MatchStatus | "upcoming" | "finished"; teamId?: string; limit?: number } = {}) {
  await dbConnect();
  const q: Record<string, unknown> = {};
  if (opts.status === "upcoming") q.status = "scheduled";
  else if (opts.status === "finished") q.status = { $in: ["completed", "abandoned"] };
  else if (opts.status === "live") q.status = { $in: ["live", "innings_break"] };
  else if (opts.status) q.status = opts.status;
  if (opts.teamId) q.$or = [{ teamA: opts.teamId }, { teamB: opts.teamId }];
  const matches = await Match.find(q)
    .sort({ startTime: opts.status === "finished" ? -1 : 1 })
    .limit(opts.limit ?? 200)
    .lean<MatchDoc[]>();
  const teams = await teamMap(matches);
  return matches.map((m) => toMatchJSON(m, teams));
}

export async function getMatch(id: string) {
  await dbConnect();
  const m = await Match.findById(id).lean<MatchDoc>();
  if (!m) throw new HttpError(404, "Match not found");
  return toMatchJSON(m, await teamMap([m]));
}

export async function createMatch(input: z.infer<typeof matchCreate>) {
  await dbConnect();
  if (input.teamA === input.teamB) throw new HttpError(400, "A team cannot play itself.");
  const teams = await Team.find({ _id: { $in: [input.teamA, input.teamB] } }, { name: 1, status: 1 }).lean<TeamDoc[]>();
  if (teams.length !== 2) throw new HttpError(404, "Both teams must exist.");
  if (teams.some((t) => t.status === "rejected")) throw new HttpError(400, "Rejected teams cannot be scheduled.");
  const count = await Match.countDocuments();
  const doc = await Match.create({
    ...input,
    title: input.title || `Match ${count + 1}`,
    oversPerInnings: input.oversPerInnings ?? site.defaultOvers,
  });
  return getMatch(String(doc._id));
}

export async function updateMatch(id: string, patch: z.infer<typeof matchUpdate>) {
  await dbConnect();
  const m = await Match.findById(id).lean<MatchDoc>();
  if (!m) throw new HttpError(404, "Match not found");
  const set: Record<string, unknown> = { ...patch };
  if (patch.toss) {
    if (patch.toss.winner && ![String(m.teamA), String(m.teamB)].includes(patch.toss.winner))
      throw new HttpError(400, "Toss winner must be one of the two teams.");
    if (patch.toss.winner && patch.toss.decision && !patch.summary) {
      const t = await Team.findById(patch.toss.winner, { name: 1 }).lean<TeamDoc>();
      set.summary = `${t?.name ?? "Team"} won the toss and chose to ${patch.toss.decision === "bat" ? "bat" : "bowl"} first`;
    }
  }
  const updated = await Match.findByIdAndUpdate(id, { $set: set }, { new: true, runValidators: true }).lean<MatchDoc>();
  return toMatchJSON(updated!, await teamMap([updated!]));
}

export async function deleteMatch(id: string) {
  await dbConnect();
  const r = await Match.findByIdAndDelete(id);
  if (!r) throw new HttpError(404, "Match not found");
  return { deleted: true };
}

/* ------------------------------------------------------------------ */
/* Live scoring                                                        */
/* ------------------------------------------------------------------ */

const SNAPSHOT_KEYS = ["innings", "currentInnings", "status", "result", "winner", "summary"] as const;
const UNDO_LIMIT = 20;

export async function applyScoreAction(id: string, action: ScoreAction, attempt = 0): Promise<MatchJSON> {
  await dbConnect();
  const doc = await Match.findById(id).select("+undoStack").lean<MatchDoc>();
  if (!doc) throw new HttpError(404, "Match not found");

  const teams = await teamMap([doc]);
  const squads: Record<string, Player[]> = {};
  const teamNames: Record<string, string> = {};
  for (const [tid, t] of teams) {
    squads[tid] = teamInfo(t).players;
    teamNames[tid] = t.name;
  }

  const engine: EngineMatch = {
    ...toMatchJSON(doc, teams),
    squads,
    teamNames,
  };
  const snapshot = JSON.parse(JSON.stringify(Object.fromEntries(SNAPSHOT_KEYS.map((k) => [k, engine[k]]))));
  let undoStack = (doc.undoStack || []) as Record<string, unknown>[];

  switch (action.type) {
    case "undo": {
      const prev = undoStack.pop();
      if (!prev) throw new HttpError(400, "Nothing to undo.");
      Object.assign(engine, prev);
      break;
    }
    case "start_innings":
      startInnings(engine, action.battingTeam);
      break;
    case "set_crease":
      setCrease(engine, { striker: action.striker, nonStriker: action.nonStriker, bowler: action.bowler });
      break;
    case "ball": {
      const { type: _t, ...ball } = action;
      void _t;
      recordBall(engine, ball);
      break;
    }
    case "swap_strike":
      swapStrike(engine);
      break;
    case "end_innings":
      endInnings(engine);
      break;
    case "manual": {
      const { type: _t, ...u } = action;
      void _t;
      applyManualUpdate(engine, u);
      break;
    }
    case "finish": {
      if (engine.innings[engine.currentInnings] && !engine.innings[engine.currentInnings].completed) endInnings(engine);
      if (engine.status !== "completed") finalizeResult(engine, teamNames);
      if (action.result) engine.result = action.result;
      if (action.winner !== undefined) engine.winner = action.winner;
      break;
    }
  }

  if (action.type !== "undo") undoStack = [...undoStack, snapshot].slice(-UNDO_LIMIT);
  if (engine.status === "completed" && engine.result) engine.summary = engine.result;

  // Optimistic concurrency: only write if nobody else changed the match meanwhile.
  const res = await Match.updateOne(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    { _id: id, updatedAt: (doc as { updatedAt?: Date }).updatedAt } as any,
    {
      $set: {
        innings: engine.innings,
        currentInnings: engine.currentInnings,
        status: engine.status,
        result: engine.result,
        winner: engine.winner,
        summary: engine.summary,
        undoStack,
      },
    }
  );
  if (res.matchedCount === 0) {
    if (attempt < 2) return applyScoreAction(id, action, attempt + 1);
    throw new HttpError(409, "The score changed while saving. Refresh and try again.");
  }
  return getMatch(id);
}
