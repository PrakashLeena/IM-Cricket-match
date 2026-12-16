/** Pure cricket math helpers — safe to import on client and server. */
import type { Innings, MatchJSON } from "./types";

export const round2 = (x: number) => Math.round(x * 100) / 100;

export function oversFromBalls(balls: number) {
  return `${Math.floor(balls / 6)}${balls % 6 ? `.${balls % 6}` : ""}`;
}

/** Accepts 3.4 / "3.4" (overs.balls notation) and returns legal balls. */
export function ballsFromOvers(overs: number | string) {
  const [o, b = "0"] = String(overs).split(".");
  return Number(o) * 6 + Math.min(5, Number(b));
}

export const strikeRate = (runs: number, balls: number) => (balls > 0 ? round2((runs / balls) * 100) : 0);
export const economy = (runs: number, balls: number) => (balls > 0 ? round2((runs / balls) * 6) : 0);
export const runRate = (runs: number, balls: number) => (balls > 0 ? round2((runs / balls) * 6) : 0);

export function requiredRunRate(inn: Innings | undefined, oversPerInnings: number) {
  if (!inn || inn.target == null || inn.completed) return null;
  const need = inn.target - inn.runs;
  const ballsLeft = oversPerInnings * 6 - inn.balls;
  if (need <= 0 || ballsLeft <= 0) return null;
  return round2((need / ballsLeft) * 6);
}

export function chaseLine(inn: Innings | undefined, oversPerInnings: number) {
  if (!inn || inn.target == null || inn.completed) return null;
  const need = inn.target - inn.runs;
  const ballsLeft = oversPerInnings * 6 - inn.balls;
  if (need <= 0) return null;
  return `Need ${need} run${need === 1 ? "" : "s"} from ${ballsLeft} ball${ballsLeft === 1 ? "" : "s"}`;
}

export function teamName(m: MatchJSON, teamId: string | null | undefined, short = false) {
  if (!teamId) return "";
  const info = String(m.teamAInfo?._id) === String(teamId) ? m.teamAInfo : String(m.teamBInfo?._id) === String(teamId) ? m.teamBInfo : null;
  if (!info) return "";
  return short ? info.shortName || abbreviate(info.name) : info.name;
}

export function abbreviate(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 3).toUpperCase();
  return parts.map((p) => p[0]).join("").slice(0, 4).toUpperCase();
}

export function scoreLine(inn?: Innings) {
  if (!inn) return "Yet to bat";
  return `${inn.runs}/${inn.wickets} (${inn.overs})`;
}
