"use client";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Text } from "@astryxdesign/core/Text";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState as AxEmptyState } from "@astryxdesign/core/EmptyState";
import { Clock, MapPin } from "lucide-react";
import type { MatchJSON } from "@/lib/types";
import { chaseLine } from "@/lib/cricket";
import { formatTime } from "@/lib/client";
import { cn } from "@/lib/cn";
import { StatusBadge } from "./StatusBadge";

function TeamRow({ m, side }: { m: MatchJSON; side: "A" | "B" }) {
  const info = side === "A" ? m.teamAInfo : m.teamBInfo;
  const id = side === "A" ? m.teamA : m.teamB;
  const inns = m.innings.filter((i) => i.battingTeam === id);
  const cur = m.innings[m.currentInnings];
  const batting = m.status === "live" && cur?.battingTeam === id && !cur.completed;
  const lost = m.status === "completed" && m.winner && m.winner !== id;
  return (
    <div className={cn("flex items-center gap-3 transition-opacity", lost && "opacity-55")}>
      <Avatar name={info?.name ?? "Team"} size="md" shape="rounded" tooltip={false} />
      <span className="min-w-0 flex-1">
        <Text weight="semibold" maxLines={1} color={batting ? "accent" : "primary"}>
          {info?.name}
        </Text>
      </span>
      {inns.length > 0 ? (
        inns.map((i, k) => (
          <span key={k} className="flex items-baseline gap-1.5">
            <span key={`${i.runs}-${i.wickets}`} className="display animate-score-pop inline-block text-xl">
              {i.runs}/{i.wickets}
            </span>
            <Text type="supporting" color="secondary">({i.overs})</Text>
          </span>
        ))
      ) : m.status !== "scheduled" ? (
        <Text type="supporting" color="secondary">Yet to bat</Text>
      ) : null}
    </div>
  );
}

export function MatchCard({ m }: { m: MatchJSON }) {
  const inn = m.innings[m.currentInnings];
  const footer =
    m.status === "completed" || m.status === "abandoned"
      ? m.result || m.summary
      : m.status === "live"
        ? chaseLine(inn, m.oversPerInnings) || m.summary || (inn ? `CRR ${inn.runRate.toFixed(2)}` : "Starting soon")
        : m.status === "innings_break"
          ? m.summary
          : m.summary;
  const live = m.status === "live" || m.status === "innings_break";

  return (
    <ClickableCard
      href={`/matches/${m._id}`}
      label={`${m.teamAInfo?.name} vs ${m.teamBInfo?.name}`}
      padding={0}
      elevation={live ? "med" : "low"}
      className={cn("glass overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg", live && "ring-1 ring-error")}
    >
      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
        <Text type="supporting" color="secondary" maxLines={1}>{m.title}</Text>
        <StatusBadge status={m.status} />
      </div>
      <div className="flex flex-col gap-3 px-4 pb-4 pt-1">
        <TeamRow m={m} side="A" />
        <TeamRow m={m} side="B" />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border bg-muted/50 px-4 py-2.5">
        {footer && (
          <span className={cn("text-xs font-semibold", m.status === "live" ? "text-error" : m.status === "completed" ? "text-success" : "text-secondary")}>
            {footer}
          </span>
        )}
        <span className="ml-auto flex items-center gap-3 text-xs text-secondary">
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
    </ClickableCard>
  );
}

export function MatchCardSkeleton() {
  return (
    <Card padding={4} className="glass">
      <div className="flex flex-col gap-3">
        <Skeleton height={14} width="40%" index={0} />
        <Skeleton height={36} index={1} />
        <Skeleton height={36} index={2} />
      </div>
    </Card>
  );
}

export function EmptyState({ icon: Icon, title, text, children }: { icon: React.ComponentType<{ className?: string }>; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <Card padding={6} className="glass animate-fade-up">
      <AxEmptyState title={title} description={text} icon={<Icon className="h-10 w-10 text-secondary" />} actions={children} />
    </Card>
  );
}
