"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Clock, Radio, Trophy } from "lucide-react";
import { useMatches } from "@/lib/client";
import { site } from "@/lib/site";
import type { MatchJSON } from "@/lib/types";
import { MatchCard } from "@/components/match/MatchCard";
import { CardSkeleton, EmptyState, PageTitle, Segmented } from "@/components/ui/stitch";

type Tab = "live" | "upcoming" | "results";
const filters: Record<Tab, (m: MatchJSON) => boolean> = {
  live: (m) => m.status === "live" || m.status === "innings_break",
  upcoming: (m) => m.status === "scheduled",
  results: (m) => m.status === "completed" || m.status === "abandoned",
};
const EMPTY: Record<Tab, string> = {
  live: "No match is live right now.",
  upcoming: "No upcoming clashes scheduled yet.",
  results: "No results yet.",
};

export function Fixtures() {
  const params = useSearchParams();
  const router = useRouter();
  const { data, isLoading } = useMatches();
  const all = data?.matches ?? [];
  const counts = { live: all.filter(filters.live).length, upcoming: all.filter(filters.upcoming).length, results: all.filter(filters.results).length };
  const raw = params.get("tab") as Tab | null;
  // Default to Live when something is live, otherwise Upcoming.
  const tab: Tab = raw && raw in filters ? raw : counts.live ? "live" : counts.upcoming ? "upcoming" : "results";
  let list = all.filter(filters[tab]);
  if (tab === "results") list = [...list].sort((a, b) => +new Date(b.startTime) - +new Date(a.startTime));

  return (
    <>
      <PageTitle
        title="Team Clashes"
        subtitle={`${site.event.date} • ${site.event.venue} • ${site.event.time}`}
        actions={
          <Segmented<Tab>
            label="Filter match fixtures"
            value={tab}
            onChange={(v) => router.replace(`/fixtures?tab=${v}`, { scroll: false })}
            items={[
              { value: "live", label: `Live (${counts.live})`, icon: <Radio className="h-4 w-4" /> },
              { value: "upcoming", label: `Upcoming (${counts.upcoming})`, icon: <Clock className="h-4 w-4" /> },
              { value: "results", label: `Results (${counts.results})`, icon: <Trophy className="h-4 w-4" /> },
            ]}
          />
        }
      />
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : list.length === 0 ? (
        <EmptyState icon={CalendarDays} title={EMPTY[tab]} text="Clashes appear here as soon as the organisers schedule them." />
      ) : (
        <section key={tab} role="tabpanel" className="stagger grid grid-cols-1 gap-4 md:grid-cols-2">
          {list.map((m) => (
            <MatchCard key={m._id} m={m} />
          ))}
        </section>
      )}
    </>
  );
}
