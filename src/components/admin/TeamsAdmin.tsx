"use client";
import { useState } from "react";
import useSWR from "swr";
import { Check, ChevronDown, Loader2, X } from "lucide-react";
import { cn } from "@/lib/client";
import { TEAM_STATUSES, type TeamStatus } from "@/lib/site";
import type { TeamJSON } from "@/lib/types";
import { TeamEditor } from "@/components/forms/TeamEditor";
import { useAdmin } from "./AdminGate";

export function TeamsAdmin() {
  const { call } = useAdmin();
  const { data, mutate, isLoading } = useSWR(["admin-teams"], () => call<{ teams: TeamJSON[] }>("/api/admin/teams"));
  const [filter, setFilter] = useState<TeamStatus | "all">("all");
  const [open, setOpen] = useState<string | null>(null);
  const teams = (data?.teams ?? []).filter((t) => filter === "all" || t.status === filter);
  const counts = Object.fromEntries(TEAM_STATUSES.map((s) => [s, data?.teams.filter((t) => t.status === s).length ?? 0]));

  const setStatus = async (t: TeamJSON, status: TeamStatus) => {
    await call(`/api/admin/teams/${t._id}`, { method: "PATCH", body: { status } });
    mutate();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(["all", ...TEAM_STATUSES] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn("rounded-full px-3 py-1.5 text-xs font-semibold capitalize", filter === s ? "bg-fg text-bg" : "border border-line bg-surface text-muted")}
          >
            {s} {s !== "all" && `(${counts[s]})`}
          </button>
        ))}
      </div>
      {isLoading && <Loader2 className="h-5 w-5 animate-spin text-muted" />}
      {teams.map((t) => (
        <div key={t._id} className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 px-4 py-3">
            <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setOpen(open === t._id ? null : t._id)}>
              <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted transition", open === t._id && "rotate-180")} />
              <div className="min-w-0">
                <div className="truncate font-semibold">{t.name}</div>
                <div className="truncate text-xs text-muted">
                  {t.captainName} · {t.email} · {t.phone} · {t.players.length} players
                </div>
              </div>
            </button>
            <span
              className={cn(
                "chip capitalize",
                t.status === "approved" ? "bg-pitch-500/15 text-pitch-600" : t.status === "pending" ? "bg-amber-500/15 text-amber-600" : "bg-red-500/15 text-red-600"
              )}
            >
              {t.status}
            </span>
            {t.status !== "approved" && (
              <button className="btn-ghost px-2.5 py-1.5 text-pitch-600" onClick={() => setStatus(t, "approved")}>
                <Check className="h-4 w-4" /> Approve
              </button>
            )}
            {t.status === "pending" && (
              <button className="btn-ghost px-2.5 py-1.5 text-red-600" onClick={() => setStatus(t, "rejected")}>
                <X className="h-4 w-4" /> Reject
              </button>
            )}
          </div>
          {open === t._id && (
            <div className="border-t border-line p-4">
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
        </div>
      ))}
      {!isLoading && !teams.length && <p className="py-6 text-center text-sm text-muted">No teams.</p>}
    </div>
  );
}
