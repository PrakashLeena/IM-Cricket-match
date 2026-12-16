"use client";
import Link from "next/link";
import type { MatchJSON } from "@/lib/types";
import { chaseLine, teamName } from "@/lib/cricket";
import { formatTime } from "@/lib/client";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { Card, StatusPill } from "@/components/ui/stitch";

function Row({ m, id }: { m: MatchJSON; id: string }) {
  const inns = m.innings.filter((i) => i.battingTeam === id);
  const cur = m.innings[m.currentInnings];
  const batting = m.status === "live" && cur?.battingTeam === id && !cur.completed;
  const won = m.status === "completed" && m.winner === id;
  const lost = m.status === "completed" && m.winner && m.winner !== id;
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={cn("flex min-w-0 items-center gap-1.5 truncate text-title-lg font-semibold", batting || won ? "text-royal-blue" : lost ? "text-muted" : "text-ink")}>
        {teamName(m, id)}
        {batting && <span className="h-2 w-2 shrink-0 rounded-full bg-turf-green" title="Batting" />}
      </span>
      {inns.map((i, k) => (
        <span key={k} className={cn("shrink-0 font-headline text-headline-md nums", batting || won ? "text-royal-blue" : lost ? "text-muted" : "text-ink")}>
          <span key={`${i.runs}/${i.wickets}`} className="inline-block animate-score-pop">
            {i.runs}/{i.wickets}
          </span>{" "}
          <span className="font-body text-body-sm font-normal text-muted">({i.overs})</span>
        </span>
      ))}
    </div>
  );
}

/** Team Clashes card (Stitch): live, upcoming and result variants. */
export function MatchCard({ m }: { m: MatchJSON }) {
  const inn = m.innings[m.currentInnings];
  const started = m.innings.length > 0;
  const footer =
    m.status === "completed" || m.status === "abandoned"
      ? m.result || m.summary
      : m.status === "live"
        ? chaseLine(inn, m.oversPerInnings) || m.summary || (inn ? `CRR ${inn.runRate.toFixed(2)}` : "Starting soon")
        : m.status === "innings_break"
          ? m.summary
          : `${formatTime(m.startTime)} • ${m.oversPerInnings} Overs`;

  return (
    <Card as="article" className={cn("flex flex-col gap-4 p-6 transition-shadow duration-200 hover:shadow-md", m.status === "live" && "border-turf-green")}>
      <div className="flex items-center justify-between gap-2">
        <StatusPill status={m.status} suffix={m.title} />
        <span className="truncate text-body-sm text-muted">{m.venue || site.event.venue}</span>
      </div>

      {started ? (
        <div className="flex flex-col gap-2">
          <Row m={m} id={m.innings[0].battingTeam} />
          <Row m={m} id={m.innings[0].bowlingTeam} />
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 py-2">
          <span className="min-w-0 truncate text-title-lg font-semibold text-ink">{m.teamAInfo?.name}</span>
          <span className="shrink-0 rounded-sm bg-subtle px-2 py-0.5 text-label-sm font-semibold text-muted">VS</span>
          <span className="min-w-0 truncate text-right text-title-lg font-semibold text-ink">{m.teamBInfo?.name}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-outline pt-2">
        <span className={cn("text-body-sm font-medium", m.status === "live" ? "text-turf-text" : m.status === "completed" ? "text-royal-blue" : "text-muted")}>{footer}</span>
        <Link href={`/matches/${m._id}`} className="shrink-0 rounded-lg bg-royal-blue px-3 py-1.5 text-label-sm font-semibold text-white transition-colors hover:bg-sky-blue">
          {m.status === "scheduled" ? "Match info" : "Open Scorecard"}
        </Link>
      </div>
    </Card>
  );
}
