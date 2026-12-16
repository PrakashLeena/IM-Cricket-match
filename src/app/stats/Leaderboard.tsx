"use client";
import { useState } from "react";
import { Crown, Flame, Gauge, Target, Trophy, Zap, BarChart3 } from "lucide-react";
import { cn, useStats } from "@/lib/client";
import type { LeaderRow } from "@/lib/types";
import { EmptyState } from "@/components/match/MatchCard";

function Board({ title, icon: Icon, rows, unit, accent, children }: { title: string; icon: React.ComponentType<{ className?: string }>; rows: LeaderRow[]; unit: string; accent: string; children?: React.ReactNode }) {
  const [leader, ...rest] = rows;
  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 className="flex items-center gap-2 font-bold">
          <Icon className={cn("h-4 w-4", accent)} /> {title}
        </h2>
        {children}
      </div>
      {!leader ? (
        <p className="px-4 py-8 text-center text-sm text-muted">No data yet</p>
      ) : (
        <>
          <div className="flex items-center gap-4 bg-gradient-to-r from-pitch-600/10 to-transparent px-4 py-4">
            <Crown className="h-6 w-6 shrink-0 text-amber-500" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-bold">{leader.name}</div>
              <div className="truncate text-xs text-muted">
                {leader.team !== leader.name ? `${leader.team} · ` : ""}
                {leader.sub}
              </div>
            </div>
            <div className="text-right">
              <div className={cn("display text-3xl font-bold tabular-nums", accent)}>{leader.value}</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted">{unit}</div>
            </div>
          </div>
          <ol className="divide-y divide-line">
            {rest.map((r, i) => (
              <li key={r.key} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="w-5 text-xs font-bold text-muted">{i + 2}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{r.name}</div>
                  <div className="truncate text-xs text-muted">{r.team !== r.name ? r.team : r.sub}</div>
                </div>
                <span className="font-bold tabular-nums">{r.value}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

export function Leaderboard() {
  const [minBalls, setMinBalls] = useState(10);
  const [level, setLevel] = useState<"player" | "team">("player");
  const { data, isLoading } = useStats(minBalls);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-3xl font-bold uppercase">Leaderboard</h1>
          <p className="text-sm text-muted">{data ? `Based on ${data.matchesCounted} match${data.matchesCounted === 1 ? "" : "es"}` : "Tournament highlights"}</p>
        </div>
        <div className="flex rounded-xl border border-line bg-surface p-1 text-sm font-semibold">
          {(["player", "team"] as const).map((l) => (
            <button key={l} onClick={() => setLevel(l)} className={cn("rounded-lg px-3 py-1.5 capitalize", level === l ? "bg-pitch-600 text-white" : "text-muted")}>
              {l === "player" ? "Players" : "Teams"} boundaries
            </button>
          ))}
        </div>
      </div>

      {isLoading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card h-64 animate-pulse" />
          ))}
        </div>
      ) : !data || data.matchesCounted === 0 ? (
        <EmptyState icon={BarChart3} title="Stats appear once matches begin" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Board title="Most Sixes" icon={Flame} rows={level === "player" ? data.mostSixes : data.teamSixes} unit="sixes" accent="text-violet-500" />
          <Board title="Most Fours" icon={Zap} rows={level === "player" ? data.mostFours : data.teamFours} unit="fours" accent="text-sky-500" />
          <Board title="Highest Strike Rate" icon={Gauge} rows={data.highestStrikeRate} unit="strike rate" accent="text-amber-500">
            <label className="flex items-center gap-1.5 text-xs text-muted">
              Min balls
              <select value={minBalls} onChange={(e) => setMinBalls(Number(e.target.value))} className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-xs font-semibold text-fg">
                {[0, 5, 10, 15, 20, 30, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </Board>
          <Board title="Top Run Scorers" icon={Trophy} rows={data.topRuns} unit="runs" accent="text-pitch-600 dark:text-flood" />
          <Board title="Top Wicket Takers" icon={Target} rows={data.topWickets} unit="wickets" accent="text-ball" />
          <Board title="Best Economy (min 2 overs)" icon={Gauge} rows={data.bestEconomy} unit="economy" accent="text-teal-500" />
        </div>
      )}
    </div>
  );
}
