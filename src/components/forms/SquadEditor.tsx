"use client";
import { Plus, Trash2 } from "lucide-react";
import { PLAYER_ROLES, site, type PlayerRole } from "@/lib/site";
import { Button, Input, Select } from "@/components/ui/stitch";

export interface PlayerDraft {
  _id?: string;
  name: string;
  role: PlayerRole;
}

export const emptyPlayer = (): PlayerDraft => ({ name: "", role: "Batsman" });
const ROLE_OPTIONS = PLAYER_ROLES.map((r) => ({ value: r, label: r }));

/** Squad list (Stitch): number • name • role • remove, with an "Add player" action. */
export function SquadEditor({ players, onChange, bare }: { players: PlayerDraft[]; onChange: (p: PlayerDraft[]) => void; bare?: boolean }) {
  const set = (i: number, patch: Partial<PlayerDraft>) => onChange(players.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  const add = players.length < site.squad.max && (
    <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => onChange([...players, emptyPlayer()])}>
      Add player
    </Button>
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-1">
        <div>
          <h2 className={bare ? "text-title-lg font-semibold text-royal-blue" : "font-headline text-headline-md text-royal-blue"}>
            Squad (<span className="nums">{players.length}</span>/{site.squad.max})
          </h2>
          <p className="text-body-sm text-muted">Minimum {site.squad.min} players required</p>
        </div>
        {add}
      </div>
      <ol className="flex flex-col gap-2">
        {players.map((p, i) => (
          <li key={i} className="grid animate-surface-enter grid-cols-12 items-center gap-2">
            <span className="col-span-1 text-center text-label-sm font-semibold text-muted nums">{i + 1}</span>
            <Input
              aria-label={`Player ${i + 1} name`}
              placeholder={`Player ${i + 1} name`}
              value={p.name}
              maxLength={60}
              onChange={(e) => set(i, { name: e.target.value })}
              className="col-span-5 py-2 sm:col-span-7"
            />
            <Select aria-label={`Player ${i + 1} role`} value={p.role} onChange={(e) => set(i, { role: e.target.value as PlayerRole })} options={ROLE_OPTIONS} className="col-span-5 px-2 py-2 sm:col-span-3 sm:px-3" />
            <button
              type="button"
              aria-label={`Remove player ${i + 1}`}
              onClick={() => onChange(players.filter((_, k) => k !== i))}
              className="col-span-1 grid h-9 w-9 place-items-center justify-self-center rounded-lg text-muted transition-colors hover:bg-danger-tint hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function OtpInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <Input
      aria-label="6-digit verification code"
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="••••••"
      value={value}
      disabled={disabled}
      autoFocus
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
      className="h-16 text-center font-mono text-[32px] font-medium tracking-[0.5em] nums"
    />
  );
}

export { Alert } from "@/components/ui/stitch";
