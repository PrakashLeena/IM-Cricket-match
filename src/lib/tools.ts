/**
 * Single source of truth for AI-callable tournament tools.
 * Registered on the MCP server (/api/mcp) and exposed to the Gemini admin assistant.
 */
import { z } from "zod";
import { DISMISSAL_KINDS, MATCH_STATUSES, PLAYER_ROLES, TEAM_STATUSES } from "./site";
import { HttpError } from "./http";
import { deleteTeam, listTeams, resolveTeam, toTeamJSON, updateTeam } from "./services/teams";
import { applyScoreAction, createMatch, getMatch, listMatches, updateMatch } from "./services/matches";
import { tournamentStats } from "./services/stats";
import { chaseLine, requiredRunRate } from "./cricket";
import { adminTeamUpdate, matchCreate, scoreAction, type ScoreAction } from "./validation";
import type { MatchJSON } from "./types";

export interface ToolDef<S extends z.ZodObject = z.ZodObject> {
  name: string;
  title: string;
  description: string;
  schema: S;
  destructive?: boolean;
  handler: (args: z.infer<S>) => Promise<unknown>;
}

const def = <S extends z.ZodObject>(t: ToolDef<S>) => t as unknown as ToolDef;

/* ---------- helpers ---------- */

async function resolveMatchId(matchId?: string) {
  if (matchId) return matchId;
  const live = await listMatches({ status: "live" });
  if (live.length === 1) return live[0]._id;
  if (live.length === 0) throw new HttpError(400, "No live match. Pass matchId (use list_matches).");
  throw new HttpError(400, `Several matches are live (${live.map((m) => `${m._id}: ${m.teamAInfo?.name} vs ${m.teamBInfo?.name}`).join("; ")}). Pass matchId.`);
}

/** Compact, AI-friendly scorecard view. */
export function scorecard(m: MatchJSON) {
  const name = (id: string) => (String(m.teamAInfo?._id) === id ? m.teamAInfo?.name : m.teamBInfo?.name) ?? id;
  return {
    matchId: m._id,
    title: m.title,
    teams: `${m.teamAInfo?.name} vs ${m.teamBInfo?.name}`,
    teamIds: { [m.teamAInfo?.name ?? "teamA"]: m.teamA, [m.teamBInfo?.name ?? "teamB"]: m.teamB },
    status: m.status,
    venue: m.venue,
    startTime: m.startTime,
    oversPerInnings: m.oversPerInnings,
    toss: m.toss.winner ? `${name(m.toss.winner)} chose to ${m.toss.decision}` : null,
    result: m.result || null,
    summary: m.summary || null,
    currentInnings: m.currentInnings + 1,
    innings: m.innings.map((inn, i) => ({
      number: i + 1,
      batting: name(inn.battingTeam),
      bowling: name(inn.bowlingTeam),
      score: `${inn.runs}/${inn.wickets} (${inn.overs} ov)`,
      runRate: inn.runRate,
      requiredRunRate: requiredRunRate(inn, m.oversPerInnings),
      chase: chaseLine(inn, m.oversPerInnings),
      target: inn.target,
      boundaries: { fours: inn.fours, sixes: inn.sixes },
      extras: inn.extras,
      completed: inn.completed,
      atCrease: { striker: inn.striker, nonStriker: inn.nonStriker, bowler: inn.currentBowler, lastOverBowler: inn.lastOverBowler },
      thisOver: inn.thisOver,
      batters: inn.batting.map((b) => ({ name: b.name, R: b.runs, B: b.balls, "4s": b.fours, "6s": b.sixes, SR: b.strikeRate, dismissal: b.dismissal })),
      bowlers: inn.bowling.map((b) => ({ name: b.name, O: b.overs, M: b.maidens, R: b.runs, W: b.wickets, ECON: b.economy })),
      fallOfWickets: inn.fallOfWickets,
    })),
  };
}

/* ---------- tool definitions ---------- */

const playerSchema = z.object({ name: z.string(), role: z.enum(PLAYER_ROLES) });

export const tools: ToolDef[] = [
  def({
    name: "list_teams",
    title: "List teams",
    description: "List registered teams with captain contact, status and squad. Filter by status.",
    schema: z.object({
      status: z.enum([...TEAM_STATUSES, "all"]).optional().describe("Default: all"),
      search: z.string().optional().describe("Part of the team name"),
    }),
    handler: async ({ status, search }) => listTeams({ status: status ?? "all", private: true, search }),
  }),

  def({
    name: "edit_team",
    title: "Edit team",
    description:
      "Edit a team by id or name: rename, change captain/phone/status (pending|approved|rejected), replace the whole squad, or add/remove/update individual players.",
    schema: z.object({
      team: z.string().describe("Team id or exact team name"),
      name: z.string().optional(),
      shortName: z.string().max(5).optional(),
      captainName: z.string().optional(),
      email: z.string().email().optional(),
      phone: z.string().optional(),
      status: z.enum(TEAM_STATUSES).optional(),
      players: z.array(playerSchema).optional().describe("Replaces the entire squad"),
      addPlayers: z.array(playerSchema).optional(),
      removePlayers: z.array(z.string()).optional().describe("Player names to remove"),
      updatePlayers: z
        .array(z.object({ name: z.string(), newName: z.string().optional(), role: z.enum(PLAYER_ROLES).optional() }))
        .optional(),
    }),
    handler: async (a) => {
      const t = await resolveTeam(a.team);
      let players = a.players ?? t.players.map((p) => ({ _id: String((p as { _id?: unknown })._id), name: p.name, role: p.role as (typeof PLAYER_ROLES)[number] }));
      if (a.removePlayers?.length) {
        const rm = new Set(a.removePlayers.map((n) => n.toLowerCase()));
        players = players.filter((p) => !rm.has(p.name.toLowerCase()));
      }
      for (const u of a.updatePlayers ?? []) {
        const p = players.find((x) => x.name.toLowerCase() === u.name.toLowerCase());
        if (!p) throw new HttpError(404, `Player "${u.name}" is not in ${t.name}`);
        if (u.newName) p.name = u.newName;
        if (u.role) p.role = u.role;
      }
      if (a.addPlayers?.length) players = [...players, ...a.addPlayers];
      const touchedSquad = a.players || a.addPlayers || a.removePlayers || a.updatePlayers;
      const patch = adminTeamUpdate.parse({
        name: a.name,
        shortName: a.shortName,
        captainName: a.captainName,
        email: a.email,
        phone: a.phone,
        status: a.status,
        players: touchedSquad ? players : undefined,
      });
      return toTeamJSON(await updateTeam(String(t._id), patch), { private: true });
    },
  }),

  def({
    name: "delete_team",
    title: "Delete team",
    description: "Delete a team by id or name. Scheduled matches involving it are removed. Use force=true if it already played.",
    destructive: true,
    schema: z.object({ team: z.string().describe("Team id or exact name"), force: z.boolean().optional() }),
    handler: async ({ team, force }) => {
      const t = await resolveTeam(team);
      return deleteTeam(String(t._id), { force });
    },
  }),

  def({
    name: "list_matches",
    title: "List matches",
    description: "List match clashes (fixtures). status: live | upcoming | finished | scheduled | completed | abandoned.",
    schema: z.object({ status: z.enum(["live", "upcoming", "finished", ...MATCH_STATUSES]).optional() }),
    handler: async ({ status }) =>
      (await listMatches({ status: status as never })).map((m) => ({
        matchId: m._id,
        title: m.title,
        teams: `${m.teamAInfo?.name} vs ${m.teamBInfo?.name}`,
        status: m.status,
        startTime: m.startTime,
        venue: m.venue,
        score: m.innings.map((i) => `${i.runs}/${i.wickets} (${i.overs})`).join(" | ") || null,
        result: m.result || null,
      })),
  }),

  def({
    name: "create_match_clash",
    title: "Create match clash",
    description: "Schedule a match between two teams (ids or names). startTime is ISO 8601 (include timezone, e.g. 2026-12-20T09:30:00+05:30).",
    schema: z.object({
      teamA: z.string(),
      teamB: z.string(),
      startTime: z.string().describe("ISO 8601 date-time"),
      venue: z.string().optional(),
      title: z.string().optional().describe('e.g. "Semi Final 1"'),
      oversPerInnings: z.number().int().min(1).max(50).optional(),
      playersPerSide: z.number().int().min(2).max(11).optional(),
    }),
    handler: async (a) => {
      const [ta, tb] = await Promise.all([resolveTeam(a.teamA), resolveTeam(a.teamB)]);
      const m = await createMatch(matchCreate.parse({ ...a, teamA: String(ta._id), teamB: String(tb._id) }));
      return scorecard(m);
    },
  }),

  def({
    name: "update_match_status",
    title: "Update match status",
    description:
      "Update match details: status (scheduled|live|innings_break|completed|abandoned), toss (winner team id/name + bat/bowl), venue, startTime, result text, summary.",
    schema: z.object({
      matchId: z.string().optional().describe("Defaults to the only live match"),
      status: z.enum(MATCH_STATUSES).optional(),
      tossWinner: z.string().optional().describe("Team id or name"),
      tossDecision: z.enum(["bat", "bowl"]).optional(),
      venue: z.string().optional(),
      startTime: z.string().optional(),
      oversPerInnings: z.number().int().min(1).max(50).optional(),
      result: z.string().optional(),
      summary: z.string().optional(),
    }),
    handler: async (a) => {
      const id = await resolveMatchId(a.matchId);
      const patch: Record<string, unknown> = {};
      for (const k of ["status", "venue", "startTime", "oversPerInnings", "result", "summary"] as const) if (a[k] !== undefined) patch[k] = a[k];
      if (a.tossWinner) {
        const t = await resolveTeam(a.tossWinner);
        patch.toss = { winner: String(t._id), decision: a.tossDecision ?? "bat" };
      }
      const { matchUpdate } = await import("./validation");
      return scorecard(await updateMatch(id, matchUpdate.parse(patch)));
    },
  }),

  def({
    name: "update_live_score",
    title: "Update live score",
    description: [
      "Update the live score of a match. Strike rate, economy, overs, run rate and team boundaries (4s/6s) are recalculated automatically.",
      "action='ball' (default): record one delivery — runs, extra (none|wide|noball|bye|legbye), optional wicket {kind, playerOut, fielder}. Requires striker, non-striker and bowler to be set.",
      "action='set_crease': set striker / nonStriker / bowler by player name (new batters & bowlers are added automatically).",
      "action='set': absolute corrections — team {runs,wickets,overs,extras}, batters [{name,runs,balls,fours,sixes,isOut,dismissal}], bowlers [{name,overs,maidens,runs,wickets}].",
      "Other actions: start_innings (optional battingTeam), swap_strike, end_innings, undo, finish (optional result text).",
    ].join(" "),
    schema: z.object({
      matchId: z.string().optional().describe("Defaults to the only live match"),
      action: z.enum(["ball", "set", "set_crease", "start_innings", "swap_strike", "end_innings", "undo", "finish"]).default("ball"),
      runs: z.number().int().min(0).max(7).optional(),
      extra: z.enum(["none", "wide", "noball", "bye", "legbye"]).optional(),
      boundary: z.boolean().optional().describe("false if 4 runs were all run"),
      wicket: z
        .object({ kind: z.enum(DISMISSAL_KINDS), playerOut: z.string().optional(), fielder: z.string().optional() })
        .optional(),
      striker: z.string().optional(),
      nonStriker: z.string().optional(),
      bowler: z.string().optional(),
      battingTeam: z.string().optional().describe("Team id or name (start_innings)"),
      innings: z.number().int().min(1).max(2).optional().describe("Innings number for action=set (default current)"),
      team: z
        .object({
          runs: z.number().int().min(0).optional(),
          wickets: z.number().int().min(0).max(10).optional(),
          overs: z.union([z.number(), z.string()]).optional(),
          extras: z
            .object({ wides: z.number(), noBalls: z.number(), byes: z.number(), legByes: z.number(), penalty: z.number() })
            .partial()
            .optional(),
        })
        .optional(),
      batters: z
        .array(
          z.object({
            name: z.string(),
            runs: z.number().int().optional(),
            balls: z.number().int().optional(),
            fours: z.number().int().optional(),
            sixes: z.number().int().optional(),
            isOut: z.boolean().optional(),
            dismissal: z.string().optional(),
          })
        )
        .optional(),
      bowlers: z
        .array(
          z.object({
            name: z.string(),
            overs: z.union([z.number(), z.string()]).optional(),
            maidens: z.number().int().optional(),
            runs: z.number().int().optional(),
            wickets: z.number().int().optional(),
          })
        )
        .optional(),
      result: z.string().optional(),
    }),
    handler: async (a) => {
      const id = await resolveMatchId(a.matchId);
      let action: ScoreAction;
      switch (a.action) {
        case "ball":
          action = scoreAction.parse({ type: "ball", runs: a.runs ?? 0, extra: a.extra ?? "none", boundary: a.boundary, wicket: a.wicket });
          // Allow setting crease in the same call
          if (a.striker || a.nonStriker || a.bowler)
            await applyScoreAction(id, scoreAction.parse({ type: "set_crease", striker: a.striker, nonStriker: a.nonStriker, bowler: a.bowler }));
          break;
        case "set":
          action = scoreAction.parse({
            type: "manual",
            innings: a.innings ? a.innings - 1 : undefined,
            team: a.team,
            batters: a.batters,
            bowlers: a.bowlers,
            striker: a.striker,
            nonStriker: a.nonStriker,
            currentBowler: a.bowler,
          });
          break;
        case "set_crease":
          action = scoreAction.parse({ type: "set_crease", striker: a.striker, nonStriker: a.nonStriker, bowler: a.bowler });
          break;
        case "start_innings": {
          const bt = a.battingTeam ? String((await resolveTeam(a.battingTeam))._id) : undefined;
          action = { type: "start_innings", battingTeam: bt };
          break;
        }
        case "finish":
          action = { type: "finish", result: a.result };
          break;
        default:
          action = { type: a.action } as ScoreAction;
      }
      return scorecard(await applyScoreAction(id, action));
    },
  }),

  def({
    name: "get_match_scorecard",
    title: "Get match scorecard",
    description: "Full scorecard of one match (defaults to the only live match).",
    schema: z.object({ matchId: z.string().optional() }),
    handler: async ({ matchId }) => scorecard(await getMatch(await resolveMatchId(matchId))),
  }),

  def({
    name: "get_tournament_stats",
    title: "Get tournament stats",
    description:
      "Tournament leaderboards (top run scorers, top wicket takers, highest strike rate with min-balls filter, most sixes/fours for players and teams, best economy) plus live scorecards.",
    schema: z.object({
      minBalls: z.number().int().min(0).optional().describe("Minimum balls faced for strike-rate ranking (default 10)"),
      limit: z.number().int().min(1).max(50).optional(),
    }),
    handler: async ({ minBalls, limit }) => {
      const [stats, live] = await Promise.all([tournamentStats({ minBalls, limit }), listMatches({ status: "live" })]);
      return { ...stats, liveScorecards: live.map(scorecard) };
    },
  }),
];

export const toolByName = new Map(tools.map((t) => [t.name, t]));

export async function runTool(name: string, args: unknown) {
  const tool = toolByName.get(name);
  if (!tool) throw new HttpError(404, `Unknown tool ${name}`);
  const parsed = tool.schema.parse(args ?? {});
  return tool.handler(parsed);
}
