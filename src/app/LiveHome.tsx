"use client";
import { useState } from "react";
import { CalendarDays, Radio, RotateCcw, Trophy } from "lucide-react";
import { useMatches } from "@/lib/client";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";
import { teamName } from "@/lib/cricket";
import type { MatchJSON } from "@/lib/types";
import { REPLAY_EVENT } from "@/components/Preloader";
import { MatchCard } from "@/components/match/MatchCard";
import { MatchBroadcast } from "@/components/match/Scorecard";
import { Button, Card, CardSkeleton, EmptyState, Pill, SectionHeading } from "@/components/ui/stitch";

/** Tournament broadcast strip (Stitch): live badge, venue, date and the "Intro" replay. */
function BroadcastStrip({ featured }: { featured?: MatchJSON }) {
  return (
    <Card className="flex animate-surface-enter flex-wrap items-center justify-between gap-2 px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {featured ? <Pill tone="live" dot>{`Live • ${featured.title}`}</Pill> : <Pill tone="neutral">No live match</Pill>}
        <span className="text-body-sm text-muted">
          {site.event.venue} • {site.event.campus}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded-sm bg-gold-tint px-2.5 py-0.5 text-label-sm font-semibold text-on-gold">
          {site.event.dateShort} • {site.event.time.toUpperCase()}
        </span>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(REPLAY_EVENT))}
          className="hidden items-center gap-1 text-label-sm font-semibold text-royal-blue hover:text-sky-blue sm:inline-flex"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Intro
        </button>
      </div>
    </Card>
  );
}

export function LiveHome() {
  const { data, isLoading } = useMatches();
  const [pick, setPick] = useState<string | null>(null);
  const all = data?.matches ?? [];
  const live = all.filter((m) => m.status === "live" || m.status === "innings_break");
  const upcoming = all.filter((m) => m.status === "scheduled").slice(0, 4);
  const results = all
    .filter((m) => m.status === "completed" || m.status === "abandoned")
    .sort((a, b) => +new Date(b.startTime) - +new Date(a.startTime))
    .slice(0, 4);
  const featured = live.find((m) => m._id === pick) ?? live[0];

  return (
    <>
      <BroadcastStrip featured={featured} />

      {isLoading ? (
        <CardSkeleton />
      ) : featured ? (
        <>
          {live.length > 1 && (
            <div className="flex gap-2 overflow-x-auto no-scrollbar" role="tablist" aria-label="Live matches">
              {live.map((m) => (
                <button
                  key={m._id}
                  role="tab"
                  aria-selected={m._id === featured._id}
                  onClick={() => setPick(m._id)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1.5 text-label-lg font-semibold transition-colors",
                    m._id === featured._id ? "border-royal-blue bg-royal-blue text-white" : "border-outline bg-card text-royal-blue hover:bg-primary-tint"
                  )}
                >
                  {m.title}: {teamName(m, m.teamA, true)} v {teamName(m, m.teamB, true)}
                </button>
              ))}
            </div>
          )}
          <MatchBroadcast m={featured} />
        </>
      ) : (
        <EmptyState icon={Radio} title="No match is live right now" text="The live scorecard appears here automatically the moment a match starts.">
          <Button href="/fixtures" icon={<CalendarDays className="h-4 w-4" />}>
            View Team Clashes
          </Button>
        </EmptyState>
      )}

      {upcoming.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionHeading icon={<CalendarDays className="h-5 w-5" />} action={<Button variant="ghost" size="sm" href="/fixtures?tab=upcoming">See all</Button>}>
            Upcoming
          </SectionHeading>
          <div className="stagger grid grid-cols-1 gap-4 md:grid-cols-2">
            {upcoming.map((m) => (
              <MatchCard key={m._id} m={m} />
            ))}
          </div>
        </section>
      )}

      {results.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionHeading icon={<Trophy className="h-5 w-5" />} action={<Button variant="ghost" size="sm" href="/fixtures?tab=results">See all</Button>}>
            Recent Results
          </SectionHeading>
          <div className="stagger grid grid-cols-1 gap-4 md:grid-cols-2">
            {results.map((m) => (
              <MatchCard key={m._id} m={m} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
