import { dbConnect } from "../db";
import { HttpError } from "../http";
import { Team, type TeamDoc } from "@/models/Team";
import { Match } from "@/models/Match";
import type { TeamJSON } from "../types";
import type { TeamStatus } from "../site";
import type { TeamRegistration } from "../validation";

export function toTeamJSON(t: TeamDoc | (TeamDoc & { toObject?: () => unknown }), opts: { private?: boolean } = {}): TeamJSON {
  const out: TeamJSON = {
    _id: String(t._id),
    name: t.name,
    shortName: t.shortName || undefined,
    captainName: t.captainName,
    players: (t.players || []).map((p) => ({ _id: String((p as { _id?: unknown })._id), name: p.name, role: p.role as TeamJSON["players"][number]["role"] })),
    status: t.status as TeamStatus,
    createdAt: (t as { createdAt?: Date }).createdAt?.toISOString(),
  };
  if (opts.private) {
    out.email = t.email;
    out.phone = t.phone;
  }
  return out;
}

export async function listTeams(opts: { status?: TeamStatus | "all"; private?: boolean; search?: string } = {}) {
  await dbConnect();
  const q: Record<string, unknown> = {};
  if (opts.status && opts.status !== "all") q.status = opts.status;
  if (opts.search) q.nameKey = { $regex: opts.search.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") };
  const teams = await Team.find(q).sort({ createdAt: -1 }).lean<TeamDoc[]>();
  return teams.map((t) => toTeamJSON(t, { private: opts.private }));
}

export async function getTeam(id: string) {
  await dbConnect();
  const t = await Team.findById(id).lean<TeamDoc>();
  if (!t) throw new HttpError(404, "Team not found");
  return t;
}

export async function findTeamByName(name: string) {
  await dbConnect();
  return Team.findOne({ nameKey: name.trim().toLowerCase() }).lean<TeamDoc>();
}

/** Resolve a team by id or (case-insensitive) name — handy for AI tools. */
export async function resolveTeam(idOrName: string) {
  await dbConnect();
  if (/^[a-f\d]{24}$/i.test(idOrName)) {
    const t = await Team.findById(idOrName).lean<TeamDoc>();
    if (t) return t;
  }
  const t = await findTeamByName(idOrName);
  if (!t) throw new HttpError(404, `Team "${idOrName}" not found`);
  return t;
}

export async function createTeam(data: TeamRegistration) {
  await dbConnect();
  const nameKey = data.name.trim().toLowerCase();
  if (await Team.exists({ nameKey })) throw new HttpError(409, "A team with this name is already registered.");
  const doc = await Team.create({
    ...data,
    shortName: data.shortName || undefined,
    nameKey,
    status: process.env.AUTO_APPROVE_TEAMS === "true" ? "approved" : "pending",
  });
  return doc.toObject() as TeamDoc;
}

export async function updateTeam(id: string, patch: Partial<TeamRegistration> & { status?: TeamStatus }) {
  await dbConnect();
  const set: Record<string, unknown> = { ...patch };
  if (patch.name) {
    const nameKey = patch.name.trim().toLowerCase();
    set.nameKey = nameKey;
    const clash = await Team.exists({ nameKey, _id: { $ne: id } });
    if (clash) throw new HttpError(409, "Another team already uses that name.");
  }
  if (patch.shortName === "") set.shortName = undefined;
  const t = await Team.findByIdAndUpdate(id, { $set: set }, { new: true, runValidators: true }).lean<TeamDoc>();
  if (!t) throw new HttpError(404, "Team not found");
  return t;
}

export async function deleteTeam(id: string, opts: { force?: boolean } = {}) {
  await dbConnect();
  const used = await Match.countDocuments({ $or: [{ teamA: id }, { teamB: id }], status: { $in: ["live", "innings_break", "completed"] } });
  if (used && !opts.force) throw new HttpError(409, "This team has played or is playing matches. Ask an admin to remove it.");
  await Match.deleteMany({ $or: [{ teamA: id }, { teamB: id }], status: { $in: ["scheduled", "abandoned"] } });
  const r = await Team.findByIdAndDelete(id);
  if (!r) throw new HttpError(404, "Team not found");
  return { deleted: true, name: r.name };
}

export async function findTeamsByEmail(email: string) {
  await dbConnect();
  return Team.find({ email: email.trim().toLowerCase() }).sort({ createdAt: 1 }).lean<TeamDoc[]>();
}
