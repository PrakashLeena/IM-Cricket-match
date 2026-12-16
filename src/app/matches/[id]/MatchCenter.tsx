"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Coins, MapPin, RefreshCw, Users } from "lucide-react";
import { cn, formatTime, useMatch } from "@/lib/client";
import { teamName } from "@/lib/cricket";
import { StatusBadge } from "@/components/match/StatusBadge";
import { LivePanel, MatchHero, Scorecard } from "@/components/match/Scorecard";
import { MatchCardSkeleton, EmptyState } from "@/components/match/MatchCard";

const TABS = ["Live", "Scorecard", "Squads", "Info"] as const;

export function MatchCenter() {
  const { id } = useParams<{ id: string }>();
  const { data, error, isLoading, isValidating } = useMatch(id);
  const [tab, setTab] = useState<(typeof TABS)[number] | null>(null);

  if (isLoading) return <MatchCardSkeleton />;
  if (error || !data) return <EmptyState icon={Clock} title="Match not found" text={error?.message} />;
  const m = data.match;
  const isLive = m.status === "live" || m.status === "innings_break";
  const tabs = TABS.filter((t) => t !== "Live" || isLive);
  const active = tab && tabs.includes(tab) ? tab : tabs[0] === "Live" ? "Live" : m.innings.length ? "Scorecard" : "Info";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link href="/fixtures" className="flex items-center gap-1 text-sm font-semibold text-muted hover:text-fg">
          <ArrowLeft className="h-4 w-4" /> Fixtures
        </Link>
        <div className="flex items-center gap-2">
          {isLive && <RefreshCw className={cn("h-3.5 w-3.5 text-muted", isValidating && "animate-spin")} />}
          <StatusBadge status={m.status} />
        </div>
      </div>
      <div>
        <h1 className="text-lg font-bold">
          {m.teamAInfo?.name} vs {m.teamBInfo?.name}
        </h1>
        <p className="text-sm text-muted">
          {m.title} · {m.oversPerInnings} overs · {m.venue}
        </p>
      </div>

      <MatchHero m={m} />

      <div className="sticky top-14 z-30 -mx-3 border-b border-line bg-bg/90 px-3 backdrop-blur sm:-mx-5 sm:px-5">
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "relative shrink-0 px-4 py-3 text-sm font-semibold transition",
                active === t ? "text-pitch-600 dark:text-flood" : "text-muted hover:text-fg"
              )}
            >
              {t}
              {active === t && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-current" />}
            </button>
          ))}
        </div>
      </div>

      {active === "Live" && (
        <div className="space-y-4">
          <LivePanel m={m} />
          {m.status === "innings_break" && <EmptyState icon={Clock} title="Innings break" text={m.summary} />}
          {m.summary && m.status === "live" && <p className="text-center text-sm text-muted">{m.summary}</p>}
        </div>
      )}

      {active === "Scorecard" &&
        (m.innings.length ? <Scorecard m={m} /> : <EmptyState icon={Clock} title="Scorecard appears once the match starts" />)}

      {active === "Squads" && (
        <div className="grid gap-3 md:grid-cols-2">
          {[m.teamAInfo, m.teamBInfo].map((t) => (
            <div key={t?._id} className="card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-4 py-2.5 font-semibold">
                <Users className="h-4 w-4 text-muted" /> {t?.name}
              </div>
              <ul className="divide-y divide-line">
                {t?.players.map((p) => (
                  <li key={p._id} className="flex justify-between px-4 py-2.5 text-sm">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-muted">{p.role}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {active === "Info" && (
        <div className="card divide-y divide-line text-sm">
          <div className="flex items-center gap-3 px-4 py-3">
            <Clock className="h-4 w-4 text-muted" /> {formatTime(m.startTime)}
          </div>
          <div className="flex items-center gap-3 px-4 py-3">
            <MapPin className="h-4 w-4 text-muted" /> {m.venue}
          </div>
          <div className="flex items-center gap-3 px-4 py-3">
            <Coins className="h-4 w-4 text-muted" />
            {m.toss.winner ? `${teamName(m, m.toss.winner)} won the toss and chose to ${m.toss.decision} first` : "Toss yet to happen"}
          </div>
          <div className="px-4 py-3 text-muted">
            {m.oversPerInnings} overs per side · {m.playersPerSide} players per side
          </div>
        </div>
      )}
    </div>
  );
}
