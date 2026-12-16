"use client";
import { useState } from "react";
import useSWR from "swr";
import { Check, ChevronDown, Shield, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { TEAM_STATUSES, type TeamStatus } from "@/lib/site";
import type { TeamJSON } from "@/lib/types";
import { TeamEditor } from "@/components/forms/TeamEditor";
import { Button, Card, EmptyState, Pill, Segmented, Spinner, TeamBadge } from "@/components/ui/stitch";
import { useAdmin } from "./AdminGate";

const tone = (s: TeamStatus) => (s === "approved" ? "live" : s === "pending" ? "gold" : "danger") as "live" | "gold" | "danger";

export function TeamsAdmin() {
  const { call } = useAdmin();
  const { data, mutate, isLoading } = useSWR(["admin-teams"], () => call<{ teams: TeamJSON[] }>("/api/admin/teams"));
  const [filter, setFilter] = useState<TeamStatus | "all">("all");
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const all = data?.teams ?? [];
  const teams = all.filter((t) => filter === "all" || t.status === filter);
  const count = (s: TeamStatus) => all.filter((t) => t.status === s).length;

  const setStatus = async (t: TeamJSON, status: TeamStatus) => {
    setBusy(t._id + status);
    try {
      await call(`/api/admin/teams/${t._id}`, { method: "PATCH", body: { status } });
      await mutate();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Filter teams"
        value={filter}
        onChange={setFilter}
        items={[{ value: "all" as const, label: `All (${all.length})` }, ...TEAM_STATUSES.map((s) => ({ value: s, label: `${s[0].toUpperCase() + s.slice(1)} (${count(s)})` }))]}
      />
      {isLoading && <Spinner className="py-8" />}
      <div className="stagger flex flex-col gap-3">
        {teams.map((t, i) => (
          <Card as="article" key={t._id} className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 p-4">
              <button type="button" aria-expanded={open === t._id} onClick={() => setOpen(open === t._id ? null : t._id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <TeamBadge name={t.name} short={t.shortName} alt={i % 2 === 1} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-title-lg font-semibold text-royal-blue">{t.name}</span>
                  <span className="block truncate text-body-sm text-muted">
                    {t.captainName} • {t.email} • {t.phone} • {t.players.length} players
                  </span>
                </span>
                <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 text-muted transition-transform", open === t._id && "rotate-180")} />
              </button>
              <Pill tone={tone(t.status)}>{t.status}</Pill>
              {t.status !== "approved" && (
                <Button size="sm" loading={busy === t._id + "approved"} icon={<Check className="h-4 w-4" />} onClick={() => setStatus(t, "approved")}>
                  Approve
                </Button>
              )}
              {t.status === "pending" && (
                <Button size="sm" variant="secondary" loading={busy === t._id + "rejected"} icon={<X className="h-4 w-4" />} onClick={() => setStatus(t, "rejected")}>
                  Reject
                </Button>
              )}
            </div>
            {open === t._id && (
              <div className="animate-surface-enter border-t border-outline p-4 md:p-6">
                <TeamEditor
                  key={t._id + t.status}
                  team={t}
                  admin
                  onSave={async (p) => {
                    await call(`/api/admin/teams/${t._id}`, { method: "PATCH", body: p });
                    mutate();
                  }}
                  onDelete={async () => {
                    await call(`/api/admin/teams/${t._id}`, { method: "DELETE" });
                    setOpen(null);
                    mutate();
                  }}
                />
              </div>
            )}
          </Card>
        ))}
      </div>
      {!isLoading && !teams.length && <EmptyState icon={Shield} title="No teams here" text="Teams appear as captains register." />}
    </div>
  );
}
