/** Plain JSON shapes shared by the server, client UI and MCP tools. */
import type { MatchStatus, PlayerRole, TeamStatus } from "./site";

export interface Player {
  _id: string;
  name: string;
  role: PlayerRole;
}

export interface TeamJSON {
  _id: string;
  name: string;
  shortName?: string;
  captainName: string;
  email?: string; // only exposed to admins / the captain
  phone?: string;
  players: Player[];
  status: TeamStatus;
  createdAt?: string;
}

export interface BatterEntry {
  playerId?: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissal: string; // "not out", "c Silva b Perera", ...
  strikeRate: number;
}

export interface BowlerEntry {
  playerId?: string;
  name: string;
  balls: number; // legal deliveries
  maidens: number;
  runs: number;
  wickets: number;
  wides: number;
  noBalls: number;
  overs: string; // "3.4"
  economy: number;
}

export interface Extras {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalty: number;
}

export interface FallOfWicket {
  wicket: number;
  score: number;
  batter: string;
  over: string;
}

export interface Innings {
  battingTeam: string;
  bowlingTeam: string;
  runs: number;
  wickets: number;
  balls: number; // legal deliveries
  overs: string;
  extras: Extras;
  fours: number;
  sixes: number;
  runRate: number;
  batting: BatterEntry[];
  bowling: BowlerEntry[];
  striker: string | null;
  nonStriker: string | null;
  currentBowler: string | null;
  lastOverBowler: string | null;
  thisOver: string[];
  overRuns: number; // runs charged to the bowler in the current over (maiden tracking)
  recentBalls: string[];
  fallOfWickets: FallOfWicket[];
  maxWickets: number;
  target: number | null;
  completed: boolean;
}

export interface MatchJSON {
  _id: string;
  title: string;
  teamA: string;
  teamB: string;
  teamAInfo?: Pick<TeamJSON, "_id" | "name" | "shortName" | "players">;
  teamBInfo?: Pick<TeamJSON, "_id" | "name" | "shortName" | "players">;
  venue: string;
  startTime: string;
  oversPerInnings: number;
  playersPerSide: number;
  status: MatchStatus;
  toss: { winner: string | null; decision: "bat" | "bowl" | null };
  innings: Innings[];
  currentInnings: number;
  result: string;
  winner: string | null;
  summary: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface LeaderRow {
  key: string;
  name: string;
  team: string;
  teamId: string;
  value: number;
  sub?: string;
}

export interface StandingRow {
  teamId: string;
  team: string;
  shortName?: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  /** Net run rate, rounded to 3 decimals. */
  nrr: number;
}

export interface TournamentStats {
  standings: StandingRow[];
  topRuns: LeaderRow[];
  topWickets: LeaderRow[];
  highestStrikeRate: LeaderRow[];
  mostSixes: LeaderRow[];
  mostFours: LeaderRow[];
  teamSixes: LeaderRow[];
  teamFours: LeaderRow[];
  bestEconomy: LeaderRow[];
  minBalls: number;
  matchesCounted: number;
}
