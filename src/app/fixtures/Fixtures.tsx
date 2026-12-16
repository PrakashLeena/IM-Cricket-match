"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { useMatches } from "@/lib/client";
import { MatchCard, MatchCardSkeleton, EmptyState } from "@/components/match/MatchCard";
import { PageHeader } from "@/components/ui/PageHeader";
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

const dayKey = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

export function Fixtures() {
  const params = useSearchParams();
  const router = useRouter();
  const raw = params.get("tab");
  const tab = TABS.some((t) => t.id === raw) ? (raw as string) : "all";
  const { data, isLoading } = useMatches();
  const all = data?.matches ?? [];
  let list = all.filter(filters[tab]);
  if (tab === "results") list = [...list].reverse();
  const liveCount = all.filter(filters.live).length;

  const groups = new Map<string, MatchJSON[]>();
  for (const m of list) groups.set(dayKey(m.startTime), [...(groups.get(dayKey(m.startTime)) ?? []), m]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="Match centre" title="Fixtures & Clashes" description="Every clash of the tournament, grouped by match day." />
      <div className="glass sticky top-16 z-30 -mx-3 border-x-0 px-3 sm:-mx-5 sm:px-5">
        <TabList value={tab} onChange={(v) => router.replace(`/fixtures${v === "all" ? "" : `?tab=${v}`}`, { scroll: false })} layout="fill">
          {TABS.map((t) => (
            <Tab
              key={t.id}
              value={t.id}
              label={t.label}
              endContent={t.id === "live" && liveCount > 0 ? <span className="ml-1 h-2 w-2 animate-pulse rounded-full bg-ball" /> : undefined}
            />
          ))}
        </TabList>
      </div>
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <MatchCardSkeleton />
          <MatchCardSkeleton />
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No matches here yet" text="Fixtures appear as soon as the organisers schedule them." />
      ) : (
        [...groups.entries()].map(([day, ms]) => (
          <section key={day} className="flex flex-col gap-3">
            <Text type="label" color="secondary">{day}</Text>
            <div className="stagger grid gap-4 md:grid-cols-2">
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
