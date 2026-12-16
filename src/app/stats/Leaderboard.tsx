"use client";
import { useState } from "react";
import { Award, BarChart3, Flame, Gauge, Target, Trophy, Zap } from "lucide-react";
import { useStats } from "@/lib/client";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import type { LeaderRow, StandingRow } from "@/lib/types";
import { Card, CardSkeleton, EmptyState, PageTitle, Segmented, Select } from "@/components/ui/stitch";

const fmtNrr = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(3)}`;

function Standings({ rows }: { rows: StandingRow[] }) {
  const showT = rows.some((r) => r.tied);
  const showNR = rows.some((r) => r.noResult);
  const th = "px-2 py-3 text-right text-label-sm font-semibold uppercase";
  const td = "px-2 py-3 text-right text-body-md nums";
  return (
    <section aria-label="Team standings" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-headline-md text-royal-blue">Team Standings</h2>
        <span className="rounded-sm bg-gold-tint px-2.5 py-0.5 text-label-sm font-semibold text-on-gold">Top {site.qualifiers} qualify for the final</span>
      </div>
      <div className="w-full overflow-x-auto rounded-xl border border-outline bg-card shadow-sm">
        <table className="w-full min-w-[480px] border-collapse text-left">
          <thead>
            <tr className="bg-royal-blue text-white">
              <th className="px-4 py-3 text-label-sm font-semibold uppercase">#</th>
              <th className="px-4 py-3 text-label-sm font-semibold uppercase">Team</th>
              <th className={th}>P</th>
              <th className={th}>W</th>
              <th className={th}>L</th>
              {showT && <th className={th}>T</th>}
              {showNR && <th className={th}>NR</th>}
              <th className={th}>NRR</th>
              <th className={cn(th, "pr-4")}>Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            {rows.map((r, i) => {
              const top = i < site.qualifiers && r.played > 0;
              return (
                <tr key={r.teamId} className={i === 0 && r.played > 0 ? "bg-primary-tint" : "bg-card"}>
                  <td className="px-4 py-3">
                    <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-full text-label-sm font-semibold nums", top ? "bg-tournament-gold text-on-gold" : "bg-subtle text-ink")}>{i + 1}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("text-title-md font-semibold", i === 0 && r.played > 0 ? "text-royal-blue" : "text-ink")}>{r.team}</span>
                  </td>
                  <td className={td}>{r.played}</td>
                  <td className={cn(td, r.won ? "font-semibold text-turf-text" : "")}>{r.won}</td>
                  <td className={cn(td, "text-muted")}>{r.lost}</td>
                  {showT && <td className={cn(td, "text-muted")}>{r.tied}</td>}
                  {showNR && <td className={cn(td, "text-muted")}>{r.noResult}</td>}
                  <td className={cn(td, r.nrr > 0 ? "font-semibold text-turf-text" : r.nrr < 0 ? "text-danger" : "text-muted")}>{fmtNrr(r.nrr)}</td>
                  <td className={cn(td, "pr-4 text-title-md font-semibold text-royal-blue")}>{r.points}</td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={9} className="px-4 py-6 text-center text-body-md text-muted">
                  Standings appear once teams are approved.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Honours({ title, icon: Icon, rows, unit, children }: { title: string; icon: React.ComponentType<{ className?: string }>; rows: LeaderRow[]; unit: string; children?: React.ReactNode }) {
  return (
    <Card as="article" className="flex flex-col gap-4 p-6">
      <div className="flex items-center justify-between gap-2 border-b border-outline pb-2">
        <h3 className="text-title-lg font-semibold text-royal-blue">{title}</h3>
        <Icon className="h-5 w-5 shrink-0 text-tournament-gold" aria-hidden />
      </div>
      {children}
      {rows.length === 0 ? (
        <p className="text-body-md text-muted">No data yet.</p>
      ) : (
        <ol className="flex flex-col gap-2 nums">
          {rows.slice(0, 5).map((r, i) => (
            <li key={r.key} className={cn("flex items-center justify-between gap-3 rounded-lg", i === 0 ? "bg-primary-tint p-2" : "px-2 py-1")}>
              <div className="min-w-0">
                <p className={cn("truncate", i === 0 ? "text-title-md font-semibold text-royal-blue" : "text-body-md font-medium")}>
                  {i + 1}. {r.name}
                </p>
                <p className="truncate text-body-sm text-muted">{r.team !== r.name ? r.team : r.sub}</p>
              </div>
              <span className={cn("shrink-0 text-right", i === 0 ? "font-headline text-headline-md text-royal-blue" : "text-title-md font-semibold")}>
                {r.value}
                <span className="sr-only"> {unit}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export function Leaderboard() {
  const [minBalls, setMinBalls] = useState(10);
  const [level, setLevel] = useState<"player" | "team">("player");
  const { data, isLoading } = useStats(minBalls);

  return (
    <div className="flex flex-col gap-8">
      <PageTitle
        title="Tournament Leaderboard"
        subtitle={data ? `Official team standings and individual honours • ${data.matchesCounted} match${data.matchesCounted === 1 ? "" : "es"} counted • updates live` : "Official team standings and individual batting & bowling honours."}
      />

      {isLoading && !data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : !data ? (
        <EmptyState icon={BarChart3} title="Stats are unavailable right now" text="Please try again in a moment." />
      ) : (
        <>
          <Standings rows={data.standings ?? []} />

          <section aria-label="Individual player honours" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-headline text-headline-md text-royal-blue">Individual Player Honours</h2>
              <Segmented
                label="Boundary leaderboards"
                value={level}
                onChange={setLevel}
                items={[
                  { value: "player", label: "Players" },
                  { value: "team", label: "Teams" },
                ]}
              />
            </div>
            {data.matchesCounted === 0 ? (
              <EmptyState icon={Award} title="Honours appear once matches begin" />
            ) : (
              <div className="stagger grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Honours title="Top Run Scorers" icon={Trophy} rows={data.topRuns} unit="runs" />
                <Honours title="Top Wicket Takers" icon={Target} rows={data.topWickets} unit="wickets" />
                <Honours title="Highest Strike Rate" icon={Gauge} rows={data.highestStrikeRate} unit="strike rate">
                  <label className="flex items-center gap-2 text-body-sm text-muted">
                    Minimum balls faced
                    <Select
                      aria-label="Minimum balls faced"
                      className="w-auto py-1.5"
                      value={String(minBalls)}
                      onChange={(e) => setMinBalls(Number(e.target.value))}
                      options={[0, 5, 10, 15, 20, 30, 50].map((n) => ({ value: String(n), label: String(n) }))}
                    />
                  </label>
                </Honours>
                <Honours title={level === "player" ? "Most Sixes" : "Most Sixes (Teams)"} icon={Flame} rows={level === "player" ? data.mostSixes : data.teamSixes} unit="sixes" />
                <Honours title={level === "player" ? "Most Fours" : "Most Fours (Teams)"} icon={Zap} rows={level === "player" ? data.mostFours : data.teamFours} unit="fours" />
                <Honours title="Best Economy" icon={Award} rows={data.bestEconomy} unit="economy">
                  <p className="text-body-sm text-muted">Minimum 2 overs bowled</p>
                </Honours>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
