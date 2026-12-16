"use client";
import { useState } from "react";
import useSWR from "swr";
import { Pencil, Plus, Radio, Trash2, X } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Spinner } from "@astryxdesign/core/Spinner";
import { TextInput } from "@astryxdesign/core/TextInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { Selector } from "@astryxdesign/core/Selector";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { formatTime, useMatches } from "@/lib/client";
import { cn } from "@/lib/cn";
import { MATCH_STATUSES, site } from "@/lib/site";
import type { MatchJSON, TeamJSON } from "@/lib/types";
import { Alert } from "@/components/forms/SquadEditor";
import { StatusBadge } from "@/components/match/StatusBadge";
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
  const teamOptions = teams
    .filter((t) => t.status !== "rejected")
    .map((t) => ({ value: t._id, label: t.name, description: t.status === "pending" ? "Pending approval" : undefined }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.startTime) return setError("Pick a start time.");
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
      <div className="grid gap-4 sm:grid-cols-2">
        <Selector label="Team A" isRequired hasSearch isDisabled={!!match} value={f.teamA || undefined} onChange={(v) => setF({ ...f, teamA: v ?? "" })} options={teamOptions} placeholder="Select team…" />
        <Selector label="Team B" isRequired hasSearch isDisabled={!!match} value={f.teamB || undefined} onChange={(v) => setF({ ...f, teamB: v ?? "" })} options={teamOptions.filter((o) => o.value !== f.teamA)} placeholder="Select team…" />
        <TextInput label="Title" isOptional placeholder="Match 1 / Final" value={f.title} onChange={(v) => setF({ ...f, title: v })} />
        <TextInput label="Venue" value={f.venue} onChange={(v) => setF({ ...f, venue: v })} />
        <DateTimeInput label="Start time" isRequired value={(f.startTime || undefined) as ISODateTimeString | undefined} onChange={(v) => setF({ ...f, startTime: v ?? "" })} timeOptionInterval={15} />
        <div className="grid grid-cols-2 gap-3">
          <NumberInput label="Overs" value={f.oversPerInnings} onChange={(v) => setF({ ...f, oversPerInnings: v })} min={1} max={50} isIntegerOnly hasNumberSteppers />
          <NumberInput label="Players/side" value={f.playersPerSide} onChange={(v) => setF({ ...f, playersPerSide: v })} min={2} max={11} isIntegerOnly hasNumberSteppers />
        </div>
        {match && (
          <>
            <Selector label="Status" value={f.status} onChange={(v) => v && setF({ ...f, status: v as MatchJSON["status"] })} options={MATCH_STATUSES.map((s) => ({ value: s, label: label(s) }))} />
            <div className="grid grid-cols-2 gap-3">
              <Selector
                label="Toss winner"
                isOptional
                hasClear
                value={f.tossWinner || null}
                onChange={(v) => setF({ ...f, tossWinner: v ?? "" })}
                options={[
                  { value: match.teamA, label: match.teamAInfo?.name ?? "Team A" },
                  { value: match.teamB, label: match.teamBInfo?.name ?? "Team B" },
                ]}
              />
              <Selector label="Chose to" value={f.tossDecision} onChange={(v) => v && setF({ ...f, tossDecision: v as "bat" | "bowl" })} options={[{ value: "bat", label: "Bat" }, { value: "bowl", label: "Bowl" }]} />
            </div>
            <span className="sm:col-span-2">
              <TextInput label="Result text" isOptional description="Overrides the automatically calculated result." value={f.result} onChange={(v) => setF({ ...f, result: v })} />
            </span>
          </>
        )}
      </div>
      <div className="flex gap-2">
        <Button type="submit" label={match ? "Save match" : "Create match"} variant="primary" isLoading={busy} />
        <Button label="Cancel" variant="ghost" onClick={onDone} />
      </div>
    </form>
  );
}

export function MatchesAdmin() {
  const { call } = useAdmin();
  const { data, mutate, isLoading } = useMatches();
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
        <Card padding={5} className="glass animate-fade-up">
          <div className="mb-4 flex items-center justify-between">
            <Heading level={2}>New match clash</Heading>
            <IconButton label="Close" variant="ghost" icon={<Icon icon={X} />} onClick={() => setEditing(null)} />
          </div>
          <MatchForm teams={teams} onDone={done} />
        </Card>
      ) : (
        <span>
          <Button label="Schedule match" variant="primary" icon={<Icon icon={Plus} />} onClick={() => setEditing("new")} />
        </span>
      )}
      {isLoading && <span className="grid place-items-center py-8"><Spinner size="lg" /></span>}
      <div className="stagger flex flex-col gap-3">
        {matches.map((m) => (
          <Card key={m._id} padding={0} className={cn("glass overflow-hidden transition-shadow hover:shadow-md", m.status === "live" && "ring-1 ring-error")}>
            <div className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-center gap-2">
                  <StatusBadge status={m.status} />
                  <Text type="supporting" color="secondary" maxLines={1}>{m.title} · {formatTime(m.startTime)} · {m.venue}</Text>
                </span>
                <Text weight="semibold" maxLines={1}>{m.teamAInfo?.name} vs {m.teamBInfo?.name}</Text>
                <Text type="supporting" color="secondary" maxLines={1}>
                  {m.innings.map((i) => `${i.runs}/${i.wickets} (${i.overs})`).join("  ·  ") || "Not started"} {m.result && `— ${m.result}`}
                </Text>
              </div>
              <Button label="Score" variant="primary" size="sm" href={`/admin/matches/${m._id}`} icon={<Icon icon={Radio} />} />
              <IconButton label="Edit match" tooltip="Edit" variant="secondary" size="sm" icon={<Icon icon={Pencil} />} onClick={() => setEditing(editing === m._id ? null : m._id)} />
              <IconButton label="Delete match" tooltip="Delete" variant="secondary" size="sm" icon={<Icon icon={Trash2} />} onClick={() => setToDelete(m)} />
            </div>
            {editing === m._id && (
              <div className="border-t border-border p-4 animate-fade-up">
                <MatchForm teams={teams} match={m} onDone={done} />
              </div>
            )}
          </Card>
        ))}
      </div>
      {!isLoading && !matches.length && (
        <Card padding={6} className="glass">
          <EmptyState title="No matches scheduled yet" description="Schedule the first clash to get the tournament going." isCompact />
        </Card>
      )}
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
