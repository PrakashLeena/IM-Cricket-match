"use client";
import { useState } from "react";
import useSWR from "swr";
import { CalendarDays, Pencil, Plus, Radio, Trash2, X } from "lucide-react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { formatTime, useMatches } from "@/lib/client";
import { cn } from "@/lib/cn";
import { MATCH_STATUSES, site } from "@/lib/site";
import type { MatchJSON, TeamJSON } from "@/lib/types";
import { Alert, Button, Card, EmptyState, Field, Input, Select, Spinner, StatusPill } from "@/components/ui/stitch";
import { useAdmin } from "./AdminGate";

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const label = (s: string) => s.replace("_", " ").replace(/^./, (c) => c.toUpperCase());

function MatchForm({ teams, match, onDone }: { teams: TeamJSON[]; match?: MatchJSON; onDone: () => void }) {
  const { call } = useAdmin();
  const [f, setF] = useState({
    teamA: match?.teamA ?? "",
    teamB: match?.teamB ?? "",
    title: match?.title ?? "",
    venue: match?.venue ?? site.event.venue,
    startTime: match ? toLocalInput(match.startTime) : "",
    oversPerInnings: String(match?.oversPerInnings ?? site.defaultOvers),
    playersPerSide: String(match?.playersPerSide ?? 11),
    status: match?.status ?? "scheduled",
    tossWinner: match?.toss.winner ?? "",
    tossDecision: match?.toss.decision ?? "bat",
    result: match?.result ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const teamOptions = teams.filter((t) => t.status !== "rejected").map((t) => ({ value: t._id, label: `${t.name}${t.status === "pending" ? " (pending)" : ""}` }));
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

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
          body: { ...base, status: f.status, result: f.result, ...(f.tossWinner ? { toss: { winner: f.tossWinner, decision: f.tossDecision } } : {}) },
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

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="Team A" required>
          <Select required disabled={!!match} value={f.teamA} onChange={set("teamA")} options={teamOptions} placeholder="Select team…" />
        </Field>
        <Field label="Team B" required>
          <Select required disabled={!!match} value={f.teamB} onChange={set("teamB")} options={teamOptions.filter((o) => o.value !== f.teamA)} placeholder="Select team…" />
        </Field>
        <Field label="Title">
          <Input placeholder="Match 05 / Final" value={f.title} onChange={set("title")} />
        </Field>
        <Field label="Venue">
          <Input value={f.venue} onChange={set("venue")} />
        </Field>
        <Field label="Start time" required>
          <Input type="datetime-local" required value={f.startTime} onChange={set("startTime")} className="nums" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Overs">
            <Input type="number" min={1} max={50} required value={f.oversPerInnings} onChange={set("oversPerInnings")} className="nums" />
          </Field>
          <Field label="Players / side">
            <Input type="number" min={2} max={11} required value={f.playersPerSide} onChange={set("playersPerSide")} className="nums" />
          </Field>
        </div>
        {match && (
          <>
            <Field label="Status">
              <Select value={f.status} onChange={set("status")} options={MATCH_STATUSES.map((s) => ({ value: s, label: label(s) }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Toss winner">
                <Select
                  value={f.tossWinner}
                  onChange={set("tossWinner")}
                  placeholder="—"
                  options={[
                    { value: match.teamA, label: match.teamAInfo?.name ?? "Team A" },
                    { value: match.teamB, label: match.teamBInfo?.name ?? "Team B" },
                  ]}
                />
              </Field>
              <Field label="Elected to">
                <Select value={f.tossDecision} onChange={set("tossDecision")} options={[{ value: "bat", label: "Bat" }, { value: "bowl", label: "Field" }]} />
              </Field>
            </div>
            <Field label="Result text" hint="Optional — overrides the automatically calculated result." className="md:col-span-2">
              <Input value={f.result} onChange={set("result")} />
            </Field>
          </>
        )}
      </div>
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>
          {match ? "Save match" : "Create match"}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

export function MatchesAdmin() {
  const { call } = useAdmin();
  const { data, mutate, isLoading } = useMatches(undefined, { fresh: true });
  const { data: teamData } = useSWR(["admin-teams"], () => call<{ teams: TeamJSON[] }>("/api/admin/teams"));
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [toDelete, setToDelete] = useState<MatchJSON | null>(null);
  const [deleting, setDeleting] = useState(false);
  const teams = teamData?.teams ?? [];
  const matches = data?.matches ?? [];
  const done = () => {
    setEditing(null);
    mutate();
  };

  return (
    <div className="flex flex-col gap-4">
      {editing === "new" ? (
        <Card className="flex animate-surface-enter flex-col gap-4 p-6">
          <div className="flex items-center justify-between border-b border-outline pb-1">
            <h2 className="font-headline text-headline-md text-royal-blue">New Match Clash</h2>
            <button type="button" aria-label="Close" onClick={() => setEditing(null)} className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-subtle">
              <X className="h-4 w-4" />
            </button>
          </div>
          <MatchForm teams={teams} onDone={done} />
        </Card>
      ) : (
        <div>
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing("new")}>
            Schedule match
          </Button>
        </div>
      )}
      {isLoading && <Spinner className="py-8" />}
      <div className="stagger flex flex-col gap-3">
        {matches.map((m) => (
          <Card as="article" key={m._id} className={cn("overflow-hidden", m.status === "live" && "border-turf-green")}>
            <div className="flex flex-wrap items-center gap-3 p-4">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <StatusPill status={m.status} suffix={m.title} />
                  <span className="truncate text-body-sm text-muted">
                    {formatTime(m.startTime)} • {m.venue}
                  </span>
                </span>
                <span className="truncate text-title-lg font-semibold text-royal-blue">
                  {m.teamAInfo?.name} vs {m.teamBInfo?.name}
                </span>
                <span className="truncate text-body-sm text-muted nums">
                  {m.innings.map((i) => `${i.runs}/${i.wickets} (${i.overs})`).join("  •  ") || "Not started"} {m.result && `— ${m.result}`}
                </span>
              </div>
              <Button size="sm" href={`/admin/matches/${m._id}`} icon={<Radio className="h-4 w-4" />}>
                Score
              </Button>
              <Button size="sm" variant="secondary" aria-label="Edit match" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(editing === m._id ? null : m._id)}>
                Edit
              </Button>
              <button type="button" aria-label="Delete match" onClick={() => setToDelete(m)} className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-danger-tint hover:text-danger">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {editing === m._id && (
              <div className="animate-surface-enter border-t border-outline p-4 md:p-6">
                <MatchForm teams={teams} match={m} onDone={done} />
              </div>
            )}
          </Card>
        ))}
      </div>
      {!isLoading && !matches.length && <EmptyState icon={CalendarDays} title="No matches scheduled yet" text="Schedule the first clash to get the tournament going." />}
      <AlertDialog
        isOpen={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this match?"
        description={toDelete ? `${toDelete.teamAInfo?.name} vs ${toDelete.teamBInfo?.name} and its scorecard will be permanently removed.` : ""}
        actionLabel="Delete match"
        isActionLoading={deleting}
        onAction={async () => {
          if (!toDelete) return;
          setDeleting(true);
          try {
            await call(`/api/admin/matches/${toDelete._id}`, { method: "DELETE" });
            mutate();
          } finally {
            setDeleting(false);
            setToDelete(null);
          }
        }}
      />
    </div>
  );
}
