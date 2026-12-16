"use client";
import { ArrowRight, CalendarDays, Radio, Trophy, UserPlus, BarChart3 } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { useMatches } from "@/lib/client";
import { site } from "@/lib/site";
import { MatchCard, MatchCardSkeleton, EmptyState } from "@/components/match/MatchCard";
import { SectionTitle } from "@/components/ui/PageHeader";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { DarkSurface } from "@/components/ui/DarkSurface";

const seeAll = (href: string) => <Button label="See all" variant="ghost" size="sm" href={href} endContent={<Icon icon={ArrowRight} size="sm" />} />;

export function LiveHome() {
  const { data, isLoading } = useMatches();
  const all = data?.matches ?? [];
  const live = all.filter((m) => m.status === "live" || m.status === "innings_break");
  const upcoming = all.filter((m) => m.status === "scheduled").slice(0, 4);
  const results = all
    .filter((m) => m.status === "completed" || m.status === "abandoned")
    .sort((a, b) => +new Date(b.startTime) - +new Date(a.startTime))
    .slice(0, 4);

  return (
    <div className="flex flex-col gap-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-700 px-5 py-7 text-white shadow-xl ring-1 ring-white/10 sm:px-9 sm:py-10 animate-fade-up">
        <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-navy-400/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-sky-300/10 blur-3xl" />
        <DarkSurface>
        <div className="relative flex flex-col gap-6 bg-transparent sm:flex-row sm:items-center">
          <BrandLogo size={104} priority className="p-2 shadow-2xl sm:p-2.5" />
          <div className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-navy-400">
              {live.length > 0 && <span className="h-2 w-2 animate-pulse rounded-full bg-ball" />}
              {live.length > 0 ? `${live.length} match${live.length > 1 ? "es" : ""} live now` : "Tournament hub"}
            </span>
            <h1 className="display text-3xl leading-tight text-white sm:text-5xl">{site.name}</h1>
            <p className="max-w-xl text-sm text-white/70 sm:text-base">{site.tagline}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button label="Fixtures" variant="primary" href="/fixtures" icon={<Icon icon={CalendarDays} />} />
              <Button label="Leaderboard" variant="secondary" href="/stats" icon={<Icon icon={BarChart3} />} />
              <Button label="Register a team" variant="ghost" href="/register" icon={<Icon icon={UserPlus} />} />
            </div>
          </div>
        </div>
        </DarkSurface>
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle icon={Radio} title={live.length ? "Live now" : "Live scores"} />
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <MatchCardSkeleton />
            <MatchCardSkeleton />
          </div>
        ) : live.length ? (
          <div className="stagger grid gap-4 md:grid-cols-2">
            {live.map((m) => (
              <MatchCard key={m._id} m={m} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Radio} title="No match is live right now" text="Scores update automatically the moment a match starts." />
        )}
      </section>

      {(isLoading || upcoming.length > 0) && (
        <section className="flex flex-col gap-4">
          <SectionTitle icon={CalendarDays} title="Upcoming" action={seeAll("/fixtures?tab=upcoming")} />
          <div className="stagger grid gap-4 md:grid-cols-2">{isLoading ? <MatchCardSkeleton /> : upcoming.map((m) => <MatchCard key={m._id} m={m} />)}</div>
        </section>
      )}

      {results.length > 0 && (
        <section className="flex flex-col gap-4">
          <SectionTitle icon={Trophy} title="Recent results" action={seeAll("/fixtures?tab=results")} />
          <div className="stagger grid gap-4 md:grid-cols-2">
            {results.map((m) => (
              <MatchCard key={m._id} m={m} />
            ))}
          </div>
        </section>
      )}
      <Text type="supporting" color="secondary" justify="center">Scores refresh automatically every few seconds while a match is live.</Text>
    </div>
  );
}
