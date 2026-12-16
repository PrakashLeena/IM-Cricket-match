"use client";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Banner } from "@astryxdesign/core/Banner";
import { Text } from "@astryxdesign/core/Text";
import { PLAYER_ROLES, site, type PlayerRole } from "@/lib/site";

export interface PlayerDraft {
  _id?: string;
  name: string;
  role: PlayerRole;
}

export const emptyPlayer = (): PlayerDraft => ({ name: "", role: "Batsman" });
const ROLE_OPTIONS = PLAYER_ROLES.map((r) => ({ value: r, label: r }));

export function SquadEditor({ players, onChange }: { players: PlayerDraft[]; onChange: (p: PlayerDraft[]) => void }) {
  const set = (i: number, patch: Partial<PlayerDraft>) => onChange(players.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <Text weight="semibold">Squad ({players.length}/{site.squad.max})</Text>
        <Text type="supporting" color="secondary">Minimum {site.squad.min} players</Text>
      </div>
      <ol className="flex flex-col gap-2">
        {players.map((p, i) => (
          <li key={i} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-2 animate-fade-up sm:grid-cols-[1.5rem_1fr_11rem_auto]">
            <span className="text-center text-xs font-bold text-secondary">{i + 1}</span>
            <TextInput label={`Player ${i + 1} name`} isLabelHidden placeholder="Player name" value={p.name} onChange={(v) => set(i, { name: v })} />
            <span className="col-start-2 row-start-2 sm:col-start-auto sm:row-start-auto">
              <Selector
                label={`Player ${i + 1} role`}
                isLabelHidden
                value={p.role}
                onChange={(v) => v && set(i, { role: v as PlayerRole })}
                options={ROLE_OPTIONS}
                width="100%"
              />
            </span>
            <span className="col-start-3 row-start-1 sm:col-start-auto sm:row-start-auto">
              <IconButton label={`Remove player ${i + 1}`} variant="ghost" icon={<Icon icon={Trash2} />} onClick={() => onChange(players.filter((_, k) => k !== i))} />
            </span>
          </li>
        ))}
      </ol>
      {players.length < site.squad.max && (
        <Button label="Add player" variant="secondary" width="100%" icon={<Icon icon={Plus} />} onClick={() => onChange([...players, emptyPlayer()])} />
      )}
    </div>
  );
}

export function OtpInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <TextInput
      label="6-digit code"
      isLabelHidden
      size="lg"
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="••••••"
      value={value}
      isDisabled={disabled}
      hasAutoFocus
      onChange={(v) => onChange(v.replace(/\D/g, "").slice(0, 6))}
      controlClassName="[&_input]:text-center [&_input]:text-3xl [&_input]:font-bold [&_input]:tracking-[0.6em] h-16"
    />
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: React.ReactNode }) {
  return <Banner status={kind} title={children} collapsible={false} />;
}
