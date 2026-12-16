"use client";
import { Plus, Trash2 } from "lucide-react";
import { PLAYER_ROLES, site, type PlayerRole } from "@/lib/site";

export interface PlayerDraft {
  _id?: string;
  name: string;
  role: PlayerRole;
}

export const emptyPlayer = (): PlayerDraft => ({ name: "", role: "Batsman" });

export function SquadEditor({ players, onChange }: { players: PlayerDraft[]; onChange: (p: PlayerDraft[]) => void }) {
  const set = (i: number, patch: Partial<PlayerDraft>) => onChange(players.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="label mb-0">
          Squad ({players.length}/{site.squad.max})
        </span>
        <span className="text-xs text-muted">Min {site.squad.min} players</span>
      </div>
      {players.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-6 shrink-0 text-center text-xs font-bold text-muted">{i + 1}</span>
          <input className="input flex-1" placeholder="Player name" value={p.name} maxLength={60} onChange={(e) => set(i, { name: e.target.value })} />
          <select className="input w-[7.25rem] shrink-0 px-2 sm:w-40 sm:px-3" value={p.role} onChange={(e) => set(i, { role: e.target.value as PlayerRole })}>
            {PLAYER_ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <button type="button" aria-label="Remove player" onClick={() => onChange(players.filter((_, k) => k !== i))} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-red-500/10 hover:text-red-500">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      {players.length < site.squad.max && (
        <button type="button" onClick={() => onChange([...players, emptyPlayer()])} className="btn-ghost w-full border-dashed">
          <Plus className="h-4 w-4" /> Add player
        </button>
      )}
    </div>
  );
}

export function OtpInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <input
      className="input display text-center text-3xl font-bold tracking-[0.6em]"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="••••••"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      autoFocus
    />
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: React.ReactNode }) {
  const cls =
    kind === "error"
      ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
      : kind === "success"
        ? "border-pitch-500/30 bg-pitch-500/10 text-pitch-700 dark:text-pitch-400"
        : "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300";
  return <div className={`rounded-xl border px-3 py-2.5 text-sm ${cls}`}>{children}</div>;
}
