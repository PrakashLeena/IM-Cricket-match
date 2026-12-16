"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Shield, UserPlus } from "lucide-react";
import { cn, useTeams } from "@/lib/client";
import { abbreviate } from "@/lib/cricket";
import { EmptyState, MatchCardSkeleton } from "@/components/match/MatchCard";

export function TeamsList() {
  const { data, isLoading } = useTeams();
  const [open, setOpen] = useState<string | null>(null);
  const teams = data?.teams ?? [];
  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <h1 className="display text-3xl font-bold uppercase">Teams</h1>
        <Link href="/register" className="btn-primary">
          <UserPlus className="h-4 w-4" /> Register
        </Link>
      </div>
      {isLoading ? (
        <MatchCardSkeleton />
      ) : !teams.length ? (
        <EmptyState icon={Shield} title="No teams yet" text="Be the first to register!" />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {teams.map((t) => (
            <div key={t._id} className="card overflow-hidden">
              <button onClick={() => setOpen(open === t._id ? null : t._id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-pitch-600 to-pitch-900 text-xs font-bold text-white">
                  {t.shortName || abbreviate(t.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{t.name}</div>
                  <div className="text-xs text-muted">
                    Capt. {t.captainName} · {t.players.length} players
                  </div>
                </div>
                {t.status === "pending" && <span className="chip bg-amber-500/15 text-amber-600 dark:text-amber-300">Pending</span>}
                <ChevronDown className={cn("h-4 w-4 text-muted transition", open === t._id && "rotate-180")} />
              </button>
              {open === t._id && (
                <ul className="divide-y divide-line border-t border-line">
                  {t.players.map((p) => (
                    <li key={p._id} className="flex justify-between px-4 py-2 text-sm">
                      <span>{p.name}</span>
                      <span className="text-muted">{p.role}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
