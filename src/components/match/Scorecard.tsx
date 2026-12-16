"use client";
import { useState, useSyncExternalStore } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import type { Innings, MatchJSON } from "@/lib/types";
import { chaseLine, requiredRunRate, teamName } from "@/lib/cricket";
import { cn } from "@/lib/cn";
import { BallChip } from "./StatusBadge";
import { DarkSurface } from "@/components/ui/DarkSurface";

const Num = ({ children, strong }: { children: React.ReactNode; strong?: boolean }) => (
  <span className={cn("block text-right tabular-nums", strong && "font-bold")}>{children}</span>
);
const H = ({ children }: { children: React.ReactNode }) => <span className="block text-right">{children}</span>;

export function TeamSummary({ m, inn }: { m: MatchJSON; inn: Innings }) {
  const rrr = requiredRunRate(inn, m.oversPerInnings);
  const extras = inn.extras.wides + inn.extras.noBalls + inn.extras.byes + inn.extras.legByes + inn.extras.penalty;
  const items = [
    { k: "CRR", v: inn.runRate.toFixed(2) },
    ...(rrr != null ? [{ k: "RRR", v: rrr.toFixed(2) }] : []),
    { k: "Fours", v: inn.fours },
    { k: "Sixes", v: inn.sixes },
    { k: "Extras", v: extras },
  ];
  return (
    <div className="stagger grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((i) => (
        <Card key={i.k} padding={2} className="glass text-center">
          <Text type="supporting" color="secondary" display="block" justify="center" maxLines={1}>{i.k}</Text>
          <span className="display mt-0.5 block text-lg sm:text-2xl">{i.v}</span>
        </Card>
      ))}
    </div>
  );
}

function BattingTable({ inn }: { inn: Innings }) {
  return (
    <div className="overflow-x-auto">
    <Table density="compact" hasHover>
      <TableHeader>
        <TableRow isHeaderRow>
          <TableHeaderCell>Batter</TableHeaderCell>
          <TableHeaderCell><H>R</H></TableHeaderCell>
          <TableHeaderCell><H>B</H></TableHeaderCell>
          <TableHeaderCell><H>4s</H></TableHeaderCell>
          <TableHeaderCell><H>6s</H></TableHeaderCell>
          <TableHeaderCell><H>SR</H></TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {inn.batting.map((b) => {
          const atCrease = b.name === inn.striker || b.name === inn.nonStriker;
          return (
            <TableRow key={b.name}>
              <TableCell>
                <span className="flex min-w-36 flex-col">
                  <Text weight="semibold" color={atCrease ? "accent" : "primary"}>
                    {b.name}
                    {b.name === inn.striker ? " *" : ""}
                  </Text>
                  <Text type="supporting" color="secondary">{b.dismissal}</Text>
                </span>
              </TableCell>
              <TableCell><Num strong>{b.runs}</Num></TableCell>
              <TableCell><Num>{b.balls}</Num></TableCell>
              <TableCell><Num>{b.fours}</Num></TableCell>
              <TableCell><Num>{b.sixes}</Num></TableCell>
              <TableCell><Num>{b.strikeRate.toFixed(2)}</Num></TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
    </div>
  );
}

/** True on screens ≥ 640px (sm). Server render assumes desktop. */
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const q = window.matchMedia("(min-width: 640px)");
      q.addEventListener("change", cb);
      return () => q.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 640px)").matches,
    () => true
  );
}

function BowlingTable({ inn, compact: forceCompact }: { inn: Innings; compact?: boolean }) {
  const wide = useWide();
  const compact = forceCompact || !wide; // phones: Wd/Nb live in the extras breakdown
  return (
    <div className="overflow-x-auto">
    <Table density="compact" hasHover emptyState={<Text color="secondary">No overs bowled yet.</Text>}>
      <TableHeader>
        <TableRow isHeaderRow>
          <TableHeaderCell>Bowler</TableHeaderCell>
          <TableHeaderCell><H>O</H></TableHeaderCell>
          <TableHeaderCell><H>M</H></TableHeaderCell>
          <TableHeaderCell><H>R</H></TableHeaderCell>
          <TableHeaderCell><H>W</H></TableHeaderCell>
          {!compact && <TableHeaderCell><H>Wd</H></TableHeaderCell>}
          {!compact && <TableHeaderCell><H>Nb</H></TableHeaderCell>}
          <TableHeaderCell><H>Econ</H></TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {inn.bowling.map((b) => (
          <TableRow key={b.name}>
            <TableCell>
              <span className="block min-w-24">
                <Text weight="semibold" color={b.name === inn.currentBowler ? "accent" : "primary"}>{b.name}</Text>
              </span>
            </TableCell>
            <TableCell><Num>{b.overs}</Num></TableCell>
            <TableCell><Num>{b.maidens}</Num></TableCell>
            <TableCell><Num>{b.runs}</Num></TableCell>
            <TableCell><Num strong>{b.wickets}</Num></TableCell>
            {!compact && <TableCell><Num>{b.wides}</Num></TableCell>}
            {!compact && <TableCell><Num>{b.noBalls}</Num></TableCell>}
            <TableCell><Num>{b.economy.toFixed(2)}</Num></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
    </div>
  );
}

function BallStrip({ title, balls, size }: { title: string; balls: string[]; size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto px-4 py-3 no-scrollbar">
      <span className="mr-1 shrink-0"><Text type="label" color="secondary">{title}</Text></span>
      {balls.length ? balls.map((b, i) => <span key={`${i}-${b}`} className="animate-fade-up"><BallChip v={b} size={size} /></span>) : <Text color="secondary">—</Text>}
    </div>
  );
}

export function LivePanel({ m }: { m: MatchJSON }) {
  const inn = m.innings[m.currentInnings];
  if (!inn || inn.completed) return null;
  const crease = { ...inn, batting: [inn.striker, inn.nonStriker].map((n) => inn.batting.find((b) => b.name === n)).filter((b): b is Innings["batting"][number] => Boolean(b)) };
  const bowlerName = inn.currentBowler || inn.lastOverBowler;
  const bowling = { ...inn, bowling: inn.bowling.filter((b) => b.name === bowlerName) };
  return (
    <Card padding={0} className="glass overflow-hidden animate-fade-up">
      {crease.batting.length ? <BattingTable inn={crease} /> : <span className="block p-4"><Text color="secondary">Waiting for batters…</Text></span>}
      <div className="border-t border-border">
        <BowlingTable inn={bowling} compact />
      </div>
      <div className="border-t border-border">
        <BallStrip title="This over" balls={inn.thisOver} />
      </div>
      {inn.recentBalls.length > 0 && (
        <div className="border-t border-border">
          <BallStrip title="Recent" balls={inn.recentBalls.slice(-12)} size="sm" />
        </div>
      )}
    </Card>
  );
}

function InningsCard({ m, inn }: { m: MatchJSON; inn: Innings }) {
  const squad = (String(m.teamAInfo?._id) === inn.battingTeam ? m.teamAInfo : m.teamBInfo)?.players ?? [];
  const yetToBat = squad.filter((p) => !inn.batting.some((b) => b.name.toLowerCase() === p.name.toLowerCase()));
  const e = inn.extras;
  return (
    <div className="flex flex-col gap-4">
      <TeamSummary m={m} inn={inn} />
      <Card padding={0} className="glass overflow-hidden">
        <BattingTable inn={inn} />
        <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
          <Text weight="semibold">Extras</Text>
          <Text type="supporting" color="secondary">
            <b className="mr-2 text-sm text-primary">{e.wides + e.noBalls + e.byes + e.legByes + e.penalty}</b>
            (b {e.byes}, lb {e.legByes}, w {e.wides}, nb {e.noBalls}
            {e.penalty ? `, p ${e.penalty}` : ""})
          </Text>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/40 px-4 py-3">
          <Text weight="bold">Total</Text>
          <span className="flex items-baseline gap-2">
            <span className="display text-2xl">{inn.runs}/{inn.wickets}</span>
            <Text type="supporting" color="secondary">({inn.overs} Ov, RR {inn.runRate.toFixed(2)})</Text>
          </span>
        </div>
        {yetToBat.length > 0 && (
          <div className="border-t border-border px-4 py-3">
            <Text type="supporting" color="secondary">
              <b className="uppercase tracking-wide">{inn.completed ? "Did not bat" : "Yet to bat"}: </b>
              {yetToBat.map((p) => p.name).join(", ")}
            </Text>
          </div>
        )}
        {inn.fallOfWickets.length > 0 && (
          <div className="border-t border-border px-4 py-3">
            <Text type="supporting" color="secondary">
              <b className="uppercase tracking-wide">Fall of wickets: </b>
              {inn.fallOfWickets.map((f) => `${f.score}-${f.wicket} (${f.batter}, ${f.over} ov)`).join(" · ")}
            </Text>
          </div>
        )}
      </Card>
      <Card padding={0} className="glass overflow-hidden">
        <BowlingTable inn={inn} />
      </Card>
    </div>
  );
}

export function Scorecard({ m }: { m: MatchJSON }) {
  const [tab, setTab] = useState<string | null>(null);
  if (!m.innings.length) return null;
  const active = Number(tab ?? m.currentInnings);
  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl label="Innings" value={String(active)} onChange={setTab} layout="fill">
        {m.innings.map((inn, i) => (
          <SegmentedControlItem key={i} value={String(i)} label={`${teamName(m, inn.battingTeam, true)} · ${inn.runs}/${inn.wickets}`} />
        ))}
      </SegmentedControl>
      {m.innings[active] && <InningsCard key={active} m={m} inn={m.innings[active]} />}
    </div>
  );
}

/** Floodlit scoreboard header. Always navy, in both colour modes. */
export function MatchHero({ m }: { m: MatchJSON }) {
  const inn = m.innings[m.currentInnings];
  const line = chaseLine(inn, m.oversPerInnings);
  const live = m.status === "live";
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-700 p-5 text-white shadow-xl ring-1 ring-white/10 sm:p-7">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-navy-400/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
      <DarkSurface>
      <div className="relative flex flex-col gap-4">
        {[m.teamA, m.teamB].map((id) => {
          const inns = m.innings.filter((i) => i.battingTeam === id);
          const batting = live && inn && !inn.completed && inn.battingTeam === id;
          return (
            <div key={id} className="flex items-end justify-between gap-4">
              <span className={cn("flex min-w-0 items-center gap-2 truncate text-base font-semibold sm:text-lg", batting ? "text-white" : "text-white/70")}>
                {batting && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-ball shadow-[0_0_10px_rgb(225_29_72)]" />}
                {teamName(m, id)}
              </span>
              <span className="display shrink-0 text-right text-4xl sm:text-5xl">
                {inns.length ? (
                  inns.map((i, k) => (
                    <span key={k} className="inline-flex items-baseline">
                      <span key={`${i.runs}/${i.wickets}`} className="animate-score-pop inline-block">{i.runs}/{i.wickets}</span>
                      <span className="ml-2 text-base font-medium text-white/60">({i.overs})</span>
                    </span>
                  ))
                ) : (
                  <span className="text-base font-medium text-white/50">{m.status === "scheduled" ? "—" : "Yet to bat"}</span>
                )}
              </span>
            </div>
          );
        })}
        <div className="border-t border-white/15 pt-3 text-sm font-semibold text-navy-400">
          {m.status === "completed" || m.status === "abandoned"
            ? <span className="text-gold">{m.result || m.summary}</span>
            : line || m.summary || (m.status === "scheduled" ? "Match yet to begin" : "")}
        </div>
      </div>
      </DarkSurface>
    </section>
  );
}

