"use client";
import Link from "next/link";
import { MapPin, Clock } from "lucide-react";
import type { MatchJSON } from "@/lib/types";
import { chaseLine, abbreviate } from "@/lib/cricket";
import { cn, formatTime } from "@/lib/client";
import { StatusBadge } from "./StatusBadge";

function TeamRow({ m, side }: { m: MatchJSON; side: "A" | "B" }) {
  const info = side === "A" ? m.teamAInfo : m.teamBInfo;
  const id = side === "A" ? m.teamA : m.teamB;
  const inns = m.innings.filter((i) => i.battingTeam === id);
  const batting = (m.status === "live") && m.innings[m.currentInnings]?.battingTeam === id && !m.innings[m.currentInnings]?.completed;
  const lost = m.status === "completed" && m.winner && m.winner !== id;
  return (
    <div className={cn("flex items-center gap-3", lost && "opacity-60")}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-pitch-600 to-pitch-900 text-[11px] font-bold text-white">
        {info?.shortName || abbreviate(info?.name ?? "?")}
      </span>
      <span className={cn("min-w-0 flex-1 truncate font-semibold", batting && "text-pitch-600 dark:text-flood")}>{info?.name}</span>
      <span className="display text-right text-xl font-bold tabular-nums">
        {inns.length ? (
          inns.map((i, k) => (
            <span key={k}>
              {i.runs}/{i.wickets}
              <span className="ml-1 text-sm font-medium text-muted">({i.overs})</span>
            </span>
          ))
        ) : (
          <span className="text-sm font-medium text-muted">{m.status === "scheduled" ? "" : "Yet to bat"}</span>
        )}
      </span>
    </div>
  );
}

export function MatchCard({ m, compact }: { m: MatchJSON; compact?: boolean }) {
  const inn = m.innings[m.currentInnings];
  const footer =
    m.status === "completed" || m.status === "abandoned"
      ? m.result || m.summary
      : m.status === "live"
        ? chaseLine(inn, m.oversPerInnings) || m.summary || (inn ? `CRR ${inn.runRate.toFixed(2)}` : "Starting soon")
        : m.status === "innings_break"
          ? m.summary
          : m.summary;

  return (
    <Link
      href={`/matches/${m._id}`}
      className={cn(
        "card group block overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg",
        m.status === "live" && "ring-1 ring-ball/40"
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <span className="truncate text-xs font-semibold text-muted">{m.title}</span>
        <StatusBadge status={m.status} />
      </div>
      <div className="space-y-3 px-4 py-3.5">
        <TeamRow m={m} side="A" />
        <TeamRow m={m} side="B" />
      </div>
      {!compact && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface-2 px-4 py-2.5 text-xs">
          {footer && <span className={cn("font-semibold", m.status === "live" ? "text-ball" : m.status === "completed" ? "text-pitch-700 dark:text-pitch-400" : "text-muted")}>
            {footer}
          </span>}
          <span className="ml-auto flex items-center gap-3 text-muted">
            {m.status === "scheduled" && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatTime(m.startTime)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {m.venue}
            </span>
          </span>
        </div>
      )}
    </Link>
  );
}

export function MatchCardSkeleton() {
  return (
    <div className="card animate-pulse p-4">
      <div className="mb-4 h-3 w-24 rounded bg-surface-2" />
      <div className="mb-3 h-8 rounded bg-surface-2" />
      <div className="h-8 rounded bg-surface-2" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, children }: { icon: React.ComponentType<{ className?: string }>; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <Icon className="mb-3 h-10 w-10 text-muted" />
      <h3 className="font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
