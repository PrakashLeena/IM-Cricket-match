"use client";
import { useState } from "react";
import { ChevronDown, Shield, UserPlus } from "lucide-react";
import { useTeams } from "@/lib/client";
import { cn } from "@/lib/cn";
import { Button, Card, CardSkeleton, EmptyState, PageTitle, Pill, TeamBadge } from "@/components/ui/stitch";

export function TeamsList() {
  const { data, isLoading } = useTeams();
  const [open, setOpen] = useState<string | null>(null);
  const teams = data?.teams ?? [];
  return (
    <>
      <PageTitle
        title="Teams"
        subtitle={`${teams.length} team${teams.length === 1 ? "" : "s"} registered for the tournament.`}
        actions={
          <Button href="/register" icon={<UserPlus className="h-4 w-4" />}>
            Register a team
          </Button>
        }
      />
      {isLoading ? (
        <CardSkeleton />
      ) : !teams.length ? (
        <EmptyState icon={Shield} title="No teams yet" text="Be the first to register!" />
      ) : (
        <div className="stagger grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          {teams.map((t, i) => (
            <Card as="article" key={t._id} className="overflow-hidden">
              <button
                type="button"
                aria-expanded={open === t._id}
                onClick={() => setOpen(open === t._id ? null : t._id)}
                className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-subtle"
              >
                <TeamBadge name={t.name} short={t.shortName} alt={i % 2 === 1} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-title-lg font-semibold text-royal-blue">{t.name}</span>
                  <span className="block text-body-sm text-muted">
                    Capt. {t.captainName} • {t.players.length} players
                  </span>
                </span>
                {t.status === "pending" && <Pill tone="gold">Pending</Pill>}
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-muted transition-transform", open === t._id && "rotate-180")} />
              </button>
              {open === t._id && (
                <ul className="animate-surface-enter divide-y divide-outline border-t border-outline">
                  {t.players.map((p) => (
                    <li key={p._id} className="flex justify-between px-4 py-2.5 text-body-md">
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted">{p.role}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
