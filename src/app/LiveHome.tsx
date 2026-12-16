"use client";
import Link from "next/link";
import { ArrowRight, CalendarDays, Radio, Trophy } from "lucide-react";
import { useMatches } from "@/lib/client";
import { site } from "@/lib/site";
import { MatchCard, MatchCardSkeleton, EmptyState } from "@/components/match/MatchCard";

function Section({ title, icon: Icon, href, children }: { title: string; icon: React.ComponentType<{ className?: string }>; href?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="display flex items-center gap-2 text-xl font-bold uppercase tracking-wide">
          <Icon className="h-5 w-5 text-pitch-600 dark:text-flood" />
          {title}
        </h2>
        {href && (
          <Link href={href} className="flex items-center gap-1 text-sm font-semibold text-pitch-600 dark:text-flood">
            See all <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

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
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink-900 via-ink-850 to-pitch-900 px-5 py-6 text-white sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-flood/15 blur-3xl" />
        <div className="relative flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={site.logo} alt="" className="h-16 w-16 rounded-full object-cover ring-4 ring-flood/60 sm:h-20 sm:w-20" />
          <div>
            <h1 className="display text-2xl font-bold uppercase leading-tight sm:text-4xl">{site.name}</h1>
            <p className="mt-1 text-sm text-white/70">{site.tagline}</p>
          </div>
        </div>
      </div>

      <Section title={live.length ? "Live now" : "Live scores"} icon={Radio}>
        {isLoading ? (
          <div className="grid gap-3 md:grid-cols-2">
            <MatchCardSkeleton />
            <MatchCardSkeleton />
          </div>
        ) : live.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {live.map((m) => (
              <MatchCard key={m._id} m={m} />
            ))}
          </div>
        ) : (
          <EmptyState icon={Radio} title="No match is live right now" text="Scores update automatically as soon as a match starts." />
        )}
      </Section>

      {(isLoading || upcoming.length > 0) && (
        <Section title="Upcoming" icon={CalendarDays} href="/fixtures?tab=upcoming">
          <div className="grid gap-3 md:grid-cols-2">
            {isLoading ? <MatchCardSkeleton /> : upcoming.map((m) => <MatchCard key={m._id} m={m} />)}
          </div>
        </Section>
      )}

      {results.length > 0 && (
        <Section title="Recent results" icon={Trophy} href="/fixtures?tab=results">
          <div className="grid gap-3 md:grid-cols-2">
            {results.map((m) => (
              <MatchCard key={m._id} m={m} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
