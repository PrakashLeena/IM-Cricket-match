"use client";
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Loader2, Pencil, Plus, Radio, Trash2 } from "lucide-react";
import { cn, formatTime, useMatches } from "@/lib/client";
import { MATCH_STATUSES, site } from "@/lib/site";
import type { MatchJSON, TeamJSON } from "@/lib/types";
import { Alert } from "@/components/forms/SquadEditor";
import { StatusBadge } from "@/components/match/StatusBadge";
import { useAdmin } from "./AdminGate";

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function MatchForm({ teams, match, onDone }: { teams: TeamJSON[]; match?: MatchJSON; onDone: () => void }) {
  const { call } = useAdmin();
  const [f, setF] = useState({
    teamA: match?.teamA ?? "",
    teamB: match?.teamB ?? "",
    title: match?.title ?? "",
    venue: match?.venue ?? "Main Ground",
    startTime: match ? toLocalInput(match.startTime) : "",
    oversPerInnings: match?.oversPerInnings ?? site.defaultOvers,
    playersPerSide: match?.playersPerSide ?? 11,
    status: match?.status ?? "scheduled",
    tossWinner: match?.toss.winner ?? "",
    tossDecision: match?.toss.decision ?? "bat",
    result: match?.result ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const eligible = teams.filter((t) => t.status !== "rejected");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const base = {
        title: f.title || undefined,
        venue: f.venue,
        startTime: new Date(f.startTime).toISOString(),
        oversPerInnings: Number(f.oversPerInnings),
        playersPerSide: Number(f.playersPerSide),
      };
      if (match) {
        await call(`/api/admin/matches/${match._id}`, {
          method: "PATCH",
          body: {
            ...base,
            status: f.status,
            result: f.result,
            ...(f.tossWinner ? { toss: { winner: f.tossWinner, decision: f.tossDecision } } : {}),
          },
        });
      } else {
        await call("/api/admin/matches", { method: "POST", body: { ...base, teamA: f.teamA, teamB: f.teamB } });
      }
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const sel = (k: "teamA" | "teamB", label: string) => (
    <div>
      <label className="label">{label}</label>
      <select className="input" required value={f[k]} disabled={!!match} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
        <option value="">Select team…</option>
        {eligible.map((t) => (
          <option key={t._id} value={t._id}>
            {t.name} {t.status === "pending" ? "(pending)" : ""}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        {sel("teamA", "Team A")}
        {sel("teamB", "Team B")}
        <div>
          <label className="label">Title</label>
          <input className="input" placeholder="Match 1 / Final" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </div>
        <div>
          <label className="label">Venue</label>
          <input className="input" value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} />
        </div>
        <div>
          <label className="label">Start time</label>
          <input className="input" type="datetime-local" required value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Overs</label>
            <input className="input" type="number" min={1} max={50} value={f.oversPerInnings} onChange={(e) => setF({ ...f, oversPerInnings: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Players/side</label>
            <input className="input" type="number" min={2} max={11} value={f.playersPerSide} onChange={(e) => setF({ ...f, playersPerSide: Number(e.target.value) })} />
          </div>
        </div>
        {match && (
          <>
            <div>
              <label className="label">Status</label>
              <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as MatchJSON["status"] })}>
                {MATCH_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Toss winner</label>
                <select className="input" value={f.tossWinner} onChange={(e) => setF({ ...f, tossWinner: e.target.value })}>
                  <option value="">—</option>
                  <option value={match.teamA}>{match.teamAInfo?.name}</option>
                  <option value={match.teamB}>{match.teamBInfo?.name}</option>
                </select>
              </div>
              <div>
                <label className="label">Chose to</label>
                <select className="input" value={f.tossDecision} onChange={(e) => setF({ ...f, tossDecision: e.target.value as "bat" | "bowl" })}>
                  <option value="bat">Bat</option>
                  <option value="bowl">Bowl</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="label">Result text (optional override)</label>
              <input className="input" value={f.result} onChange={(e) => setF({ ...f, result: e.target.value })} />
            </div>
          </>
        )}
      </div>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} {match ? "Save match" : "Create match"}
        </button>
        <button type="button" className="btn-ghost" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function MatchesAdmin() {
  const { call } = useAdmin();
  const { data, mutate, isLoading } = useMatches();
  const { data: teamData } = useSWR(["admin-teams"], () => call<{ teams: TeamJSON[] }>("/api/admin/teams"));
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const teams = teamData?.teams ?? [];
  const matches = data?.matches ?? [];

  const done = () => {
    setEditing(null);
    mutate();
  };

  return (
    <div className="space-y-3">
      {editing === "new" ? (
        <div className="card p-4 sm:p-5">
          <h2 className="mb-4 font-bold">New match clash</h2>
          <MatchForm teams={teams} onDone={done} />
        </div>
      ) : (
        <button className="btn-primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" /> Schedule match
        </button>
      )}
      {isLoading && <Loader2 className="h-5 w-5 animate-spin text-muted" />}
      {matches.map((m) => (
        <div key={m._id} className={cn("card overflow-hidden", m.status === "live" && "ring-1 ring-ball/40")}>
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <StatusBadge status={m.status} />
                <span className="truncate text-xs text-muted">
                  {m.title} · {formatTime(m.startTime)} · {m.venue}
                </span>
              </div>
              <div className="mt-1 truncate font-semibold">
                {m.teamAInfo?.name} vs {m.teamBInfo?.name}
              </div>
              <div className="truncate text-xs text-muted">
                {m.innings.map((i) => `${i.runs}/${i.wickets} (${i.overs})`).join("  ·  ") || "Not started"} {m.result && `— ${m.result}`}
              </div>
            </div>
            <Link href={`/admin/matches/${m._id}`} className="btn-primary px-3 py-2">
              <Radio className="h-4 w-4" /> Score
            </Link>
            <button className="btn-ghost px-3 py-2" onClick={() => setEditing(editing === m._id ? null : m._id)} aria-label="Edit">
              <Pencil className="h-4 w-4" />
            </button>
            {confirmDel === m._id ? (
              <button
                className="btn-danger px-3 py-2"
                onClick={async () => {
                  await call(`/api/admin/matches/${m._id}`, { method: "DELETE" });
                  setConfirmDel(null);
                  mutate();
                }}
              >
                Confirm delete
              </button>
            ) : (
              <button className="btn-ghost px-3 py-2 text-red-600" onClick={() => setConfirmDel(m._id)} aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          {editing === m._id && (
            <div className="border-t border-line p-4">
              <MatchForm teams={teams} match={m} onDone={done} />
            </div>
          )}
        </div>
      ))}
      {!isLoading && !matches.length && <p className="py-6 text-center text-sm text-muted">No matches scheduled yet.</p>}
    </div>
  );
}
