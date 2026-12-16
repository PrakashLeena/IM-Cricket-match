"use client";
import { useState } from "react";
import { Save, Trash2 } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Divider } from "@astryxdesign/core/Divider";
import type { TeamJSON } from "@/lib/types";
import { TEAM_STATUSES, type TeamStatus } from "@/lib/site";
import { Alert, SquadEditor, type PlayerDraft } from "./SquadEditor";

export interface TeamPatch {
  name: string;
  shortName: string;
  captainName: string;
  phone: string;
  players: PlayerDraft[];
  status?: TeamStatus;
}

export function TeamEditor({ team, admin, onSave, onDelete }: { team: TeamJSON; admin?: boolean; onSave: (patch: TeamPatch) => Promise<void>; onDelete: () => Promise<void> }) {
  const [f, setF] = useState({ name: team.name, shortName: team.shortName ?? "", captainName: team.captainName, phone: team.phone ?? "", status: team.status });
  const [players, setPlayers] = useState<PlayerDraft[]>(team.players.map((p) => ({ _id: p._id, name: p.name, role: p.role })));
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [confirm, setConfirm] = useState(false);

  async function save(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy("save");
    setMsg(null);
    try {
      await onSave({ ...f, status: admin ? f.status : undefined, players: players.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim() })) });
      setMsg({ kind: "success", text: "Changes saved." });
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function del() {
    setBusy("delete");
    try {
      await onDelete();
      setConfirm(false);
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
      setConfirm(false);
      setBusy(null);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
        <TextInput label="Team name" isRequired value={f.name} onChange={(v) => setF({ ...f, name: v })} />
        <TextInput label="Short name" value={f.shortName} onChange={(v) => setF({ ...f, shortName: v.slice(0, 5) })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Captain" isRequired value={f.captainName} onChange={(v) => setF({ ...f, captainName: v })} />
        <TextInput label="Phone" type="tel" isRequired value={f.phone} onChange={(v) => setF({ ...f, phone: v })} />
      </div>
      {admin && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Captain email" value={team.email ?? ""} isReadOnly />
          <Selector label="Status" value={f.status} onChange={(v) => v && setF({ ...f, status: v as TeamStatus })} options={TEAM_STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} />
        </div>
      )}
      <SquadEditor players={players} onChange={setPlayers} />
      <Divider />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" label="Save changes" variant="primary" isLoading={busy === "save"} icon={<Icon icon={Save} />} />
        <span className="ml-auto">
          <Button label="Delete team" variant="destructive" icon={<Icon icon={Trash2} />} onClick={() => setConfirm(true)} />
        </span>
      </div>
      <AlertDialog
        isOpen={confirm}
        onOpenChange={setConfirm}
        title={`Delete ${team.name}?`}
        description="The team, its squad and any scheduled matches will be removed. This cannot be undone."
        actionLabel="Delete team"
        onAction={del}
        isActionLoading={busy === "delete"}
      />
    </form>
  );
}
