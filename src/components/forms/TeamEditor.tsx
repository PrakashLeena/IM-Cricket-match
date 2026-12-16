"use client";
import { useState } from "react";
import { Loader2, Save, Trash2 } from "lucide-react";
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

export function TeamEditor({
  team,
  admin,
  onSave,
  onDelete,
}: {
  team: TeamJSON;
  admin?: boolean;
  onSave: (patch: TeamPatch) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [f, setF] = useState({ name: team.name, shortName: team.shortName ?? "", captainName: team.captainName, phone: team.phone ?? "", status: team.status });
  const [players, setPlayers] = useState<PlayerDraft[]>(team.players.map((p) => ({ _id: p._id, name: p.name, role: p.role })));
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [confirm, setConfirm] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy("save");
    setMsg(null);
    try {
      await onSave({ ...f, status: admin ? f.status : undefined, players: players.filter((p) => p.name.trim()).map((p) => ({ ...p, name: p.name.trim() })) });
      setMsg({ kind: "success", text: "Saved." });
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
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
      setBusy(null);
    }
  }

  const input = (k: "name" | "shortName" | "captainName" | "phone", label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label">{label}</label>
      <input className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} />
    </div>
  );

  return (
    <form onSubmit={save} className="space-y-4">
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        {input("name", "Team name", { required: true })}
        {input("shortName", "Short", { maxLength: 5 })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {input("captainName", "Captain", { required: true })}
        {input("phone", "Phone", { required: true })}
      </div>
      {admin && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Email</label>
            <input className="input" value={team.email ?? ""} disabled />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input capitalize" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as TeamStatus })}>
              {TEAM_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      )}
      <SquadEditor players={players} onChange={setPlayers} />
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <button className="btn-primary" disabled={!!busy}>
          {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
        </button>
        {!confirm ? (
          <button type="button" className="btn-ghost ml-auto text-red-600" onClick={() => setConfirm(true)}>
            <Trash2 className="h-4 w-4" /> Delete team
          </button>
        ) : (
          <div className="ml-auto flex items-center gap-2">
            <span className="text-sm text-muted">Delete permanently?</span>
            <button type="button" className="btn-ghost" onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button type="button" className="btn-danger" onClick={del} disabled={!!busy}>
              {busy === "delete" && <Loader2 className="h-4 w-4 animate-spin" />} Delete
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
