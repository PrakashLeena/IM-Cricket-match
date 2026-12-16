"use client";
import { useState } from "react";
import { Crown, Flame, Gauge, Target, Trophy, Zap, BarChart3, Shield } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { Selector } from "@astryxdesign/core/Selector";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { useStats } from "@/lib/client";
import { cn } from "@/lib/cn";
import type { LeaderRow } from "@/lib/types";
import { EmptyState } from "@/components/match/MatchCard";
import { PageHeader } from "@/components/ui/PageHeader";

function Board({ title, icon: Icon, rows, unit, tone, children }: { title: string; icon: React.ComponentType<{ className?: string }>; rows: LeaderRow[]; unit: string; tone: string; children?: React.ReactNode }) {
  const [leader, ...rest] = rows;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <Card padding={0} className="glass flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <span className="flex items-center gap-2">
          <span className={cn("grid h-8 w-8 place-items-center rounded-xl", tone)}>
            <Icon className="h-4 w-4" />
          </span>
          <Text weight="bold">{title}</Text>
        </span>
        {children}
      </div>
      {!leader ? (
        <span className="block px-4 pb-6 pt-2"><Text color="secondary">No data yet</Text></span>
      ) : (
        <>
          <div className="relative mx-3 mb-2 flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 to-navy-700 px-4 py-4 text-white">
            <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-navy-400/30 blur-2xl" />
            <Crown className="relative h-6 w-6 shrink-0 text-gold" />
            <div className="relative min-w-0 flex-1">
              <div className="truncate font-bold">{leader.name}</div>
              <div className="truncate text-xs text-white/70">
                {leader.team !== leader.name ? `${leader.team} · ` : ""}
                {leader.sub}
              </div>
            </div>
            <div className="relative text-right">
              <div className="display text-3xl">{leader.value}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/60">{unit}</div>
            </div>
          </div>
          <ol className="flex flex-col pb-2">
            {rest.map((r, i) => (
              <li key={r.key} className="flex items-center gap-3 px-4 py-2 transition-colors hover:bg-overlay-hover">
                <span className="w-4 text-xs font-bold text-secondary">{i + 2}</span>
                <Avatar name={r.name} size="sm" tooltip={false} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <Text weight="semibold" maxLines={1}>{r.name}</Text>
                  <ProgressBar label={`${r.name} ${unit}`} isLabelHidden value={(r.value / max) * 100} />
                </span>
                <span className="display w-14 text-right text-lg">{r.value}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </Card>
  );
}

export function Leaderboard() {
  const [minBalls, setMinBalls] = useState(10);
  const [level, setLevel] = useState<"player" | "team">("player");
  const { data, isLoading } = useStats(minBalls);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Tournament highlights"
        title="Leaderboard"
        description={data ? `Based on ${data.matchesCounted} match${data.matchesCounted === 1 ? "" : "es"} · updates live` : "Top performers across the tournament"}
        actions={
          <SegmentedControl label="Boundary leaderboards" value={level} onChange={(v) => setLevel(v as "player" | "team")}>
            <SegmentedControlItem value="player" label="Players" />
            <SegmentedControlItem value="team" label="Teams" icon={<Shield className="h-4 w-4" />} />
          </SegmentedControl>
        }
      />

      {isLoading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} padding={4} className="glass">
              <div className="flex flex-col gap-3">
                <Skeleton height={20} width="50%" index={i} />
                <Skeleton height={64} index={i + 1} />
                <Skeleton height={28} index={i + 2} />
              </div>
            </Card>
          ))}
        </div>
      ) : !data || data.matchesCounted === 0 ? (
        <EmptyState icon={BarChart3} title="Stats appear once matches begin" />
      ) : (
        <div className="stagger grid gap-4 md:grid-cols-2">
          <Board title="Most Sixes" icon={Flame} rows={level === "player" ? data.mostSixes : data.teamSixes} unit="sixes" tone="bg-purple-subtle text-purple-vivid" />
          <Board title="Most Fours" icon={Zap} rows={level === "player" ? data.mostFours : data.teamFours} unit="fours" tone="bg-blue-subtle text-blue-vivid" />
          <Board title="Highest Strike Rate" icon={Gauge} rows={data.highestStrikeRate} unit="strike rate" tone="bg-orange-subtle text-orange-vivid">
            <Selector
              label="Minimum balls faced"
              isLabelHidden
              size="sm"
              variant="secondary"
              value={String(minBalls)}
              onChange={(v) => v && setMinBalls(Number(v))}
              options={[0, 5, 10, 15, 20, 30, 50].map((n) => ({ value: String(n), label: `Min ${n} balls` }))}
            />
          </Board>
          <Board title="Top Run Scorers" icon={Trophy} rows={data.topRuns} unit="runs" tone="bg-accent-muted text-accent" />
          <Board title="Top Wicket Takers" icon={Target} rows={data.topWickets} unit="wickets" tone="bg-red-subtle text-red-vivid" />
          <Board title="Best Economy (min 2 overs)" icon={Gauge} rows={data.bestEconomy} unit="economy" tone="bg-teal-subtle text-teal-vivid" />
        </div>
      )}
    </div>
  );
}
