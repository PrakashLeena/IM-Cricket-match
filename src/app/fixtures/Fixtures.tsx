"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { cn, useMatches } from "@/lib/client";
import { MatchCard, MatchCardSkeleton, EmptyState } from "@/components/match/MatchCard";
import type { MatchJSON } from "@/lib/types";

const TABS = [
  { id: "all", label: "All" },
  { id: "live", label: "Live" },
  { id: "upcoming", label: "Upcoming" },
  { id: "results", label: "Results" },
] as const;

const filters: Record<string, (m: MatchJSON) => boolean> = {
  all: () => true,
  live: (m) => m.status === "live" || m.status === "innings_break",
  upcoming: (m) => m.status === "scheduled",
  results: (m) => m.status === "completed" || m.status === "abandoned",
};

function dayKey(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}

export function Fixtures() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (params.get("tab") as (typeof TABS)[number]["id"]) || "all";
  const { data, isLoading } = useMatches();
  let list = (data?.matches ?? []).filter(filters[tab] ?? filters.all);
  if (tab === "results") list = [...list].reverse();

  const groups = new Map<string, MatchJSON[]>();
  for (const m of list) {
    const k = dayKey(m.startTime);
    groups.set(k, [...(groups.get(k) ?? []), m]);
  }

  return (
    <div className="space-y-5">
      <h1 className="display text-3xl font-bold uppercase">Fixtures &amp; Clashes</h1>
      <div className="sticky top-14 z-30 -mx-3 bg-bg/90 px-3 py-2 backdrop-blur sm:-mx-5 sm:px-5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => router.replace(`/fixtures${t.id === "all" ? "" : `?tab=${t.id}`}`, { scroll: false })}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
                tab === t.id ? "bg-pitch-600 text-white" : "border border-line bg-surface text-muted hover:text-fg"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          <MatchCardSkeleton />
          <MatchCardSkeleton />
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No matches here yet" text="Fixtures appear as soon as the organisers schedule them." />
      ) : (
        [...groups.entries()].map(([day, ms]) => (
          <section key={day} className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted">{day}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {ms.map((m) => (
                <MatchCard key={m._id} m={m} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
