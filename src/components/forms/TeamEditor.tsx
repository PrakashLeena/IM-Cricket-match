"use client";
import { useState } from "react";
import { Save, Trash2 } from "lucide-react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import type { TeamJSON } from "@/lib/types";
import { TEAM_STATUSES, type TeamStatus } from "@/lib/site";
import { Alert, Button, Field, Input, Select } from "@/components/ui/stitch";
import { SquadEditor, type PlayerDraft } from "./SquadEditor";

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
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_10rem]">
        <Field label="Team name" required>
          <Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Short name">
          <Input maxLength={5} className="uppercase placeholder:normal-case" value={f.shortName} onChange={(e) => setF({ ...f, shortName: e.target.value.slice(0, 5) })} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Captain" required>
          <Input required value={f.captainName} onChange={(e) => setF({ ...f, captainName: e.target.value })} />
        </Field>
        <Field label="Phone" required>
          <Input required type="tel" className="nums" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </Field>
      </div>
      {admin && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field label="Captain email">
            <Input value={team.email ?? ""} readOnly className="bg-subtle" />
          </Field>
          <Field label="Status">
            <Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as TeamStatus })} options={TEAM_STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} />
          </Field>
        </div>
      )}
      <SquadEditor players={players} onChange={setPlayers} bare />
      <div className="flex flex-wrap items-center gap-2 border-t border-outline pt-4">
        <Button type="submit" loading={busy === "save"} icon={<Save className="h-4 w-4" />}>
          Save changes
        </Button>
        <Button variant="danger" className="ml-auto" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm(true)}>
          Delete team
        </Button>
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
