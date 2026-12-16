"use client";
import { useState } from "react";
import type { Innings, MatchJSON } from "@/lib/types";
import { requiredRunRate, chaseLine, teamName } from "@/lib/cricket";
import { cn } from "@/lib/client";
import { BallChip } from "./StatusBadge";

const th = "px-2 py-2 text-right text-[11px] font-bold uppercase tracking-wide text-muted";
const td = "px-2 py-2.5 text-right tabular-nums";

export function TeamSummary({ m, inn }: { m: MatchJSON; inn: Innings }) {
  const rrr = requiredRunRate(inn, m.oversPerInnings);
  const items = [
    { k: "CRR", v: inn.runRate.toFixed(2) },
    ...(rrr != null ? [{ k: "RRR", v: rrr.toFixed(2) }] : []),
    { k: "4s", v: inn.fours },
    { k: "6s", v: inn.sixes },
    { k: "Extras", v: inn.extras.wides + inn.extras.noBalls + inn.extras.byes + inn.extras.legByes + inn.extras.penalty },
  ];
  return (
    <div className="grid grid-cols-5 divide-x divide-line rounded-xl border border-line bg-surface-2">
      {items.map((i) => (
        <div key={i.k} className="px-1 py-2 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted">{i.k}</div>
          <div className="display text-lg font-bold tabular-nums">{i.v}</div>
        </div>
      ))}
    </div>
  );
}

export function LivePanel({ m }: { m: MatchJSON }) {
  const inn = m.innings[m.currentInnings];
  if (!inn || inn.completed) return null;
  const batters = [inn.striker, inn.nonStriker].filter(Boolean).map((n) => inn.batting.find((b) => b.name === n)!).filter(Boolean);
  const bowler = inn.bowling.find((b) => b.name === (inn.currentBowler || inn.lastOverBowler));
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-surface-2">
          <tr>
            <th className="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-muted">Batter</th>
            <th className={th}>R</th>
            <th className={th}>B</th>
            <th className={th}>4s</th>
            <th className={th}>6s</th>
            <th className={cn(th, "pr-3")}>SR</th>
          </tr>
        </thead>
        <tbody>
          {batters.length === 0 && (
            <tr>
              <td colSpan={6} className="px-3 py-3 text-muted">Waiting for batters…</td>
            </tr>
          )}
          {batters.map((b) => (
            <tr key={b.name} className="border-t border-line">
              <td className="px-3 py-2.5 font-semibold">
                {b.name}
                {b.name === inn.striker && <span className="ml-1 text-pitch-600 dark:text-flood">*</span>}
              </td>
              <td className={cn(td, "font-bold")}>{b.runs}</td>
              <td className={td}>{b.balls}</td>
              <td className={td}>{b.fours}</td>
              <td className={td}>{b.sixes}</td>
              <td className={cn(td, "pr-3")}>{b.strikeRate.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
        <thead className="border-t border-line bg-surface-2">
          <tr>
            <th className="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-muted">Bowler</th>
            <th className={th}>O</th>
            <th className={th}>M</th>
            <th className={th}>R</th>
            <th className={th}>W</th>
            <th className={cn(th, "pr-3")}>Econ</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-line">
            <td className="px-3 py-2.5 font-semibold">{bowler?.name ?? "—"}</td>
            <td className={td}>{bowler?.overs ?? 0}</td>
            <td className={td}>{bowler?.maidens ?? 0}</td>
            <td className={td}>{bowler?.runs ?? 0}</td>
            <td className={cn(td, "font-bold")}>{bowler?.wickets ?? 0}</td>
            <td className={cn(td, "pr-3")}>{(bowler?.economy ?? 0).toFixed(2)}</td>
          </tr>
        </tbody>
      </table>
      <div className="flex items-center gap-2 overflow-x-auto border-t border-line px-3 py-3 no-scrollbar">
        <span className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-wide text-muted">This over</span>
        {inn.thisOver.length ? inn.thisOver.map((b, i) => <BallChip key={i} v={b} />) : <span className="text-xs text-muted">—</span>}
      </div>
      {inn.recentBalls.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-line px-3 py-2.5 no-scrollbar">
          <span className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-wide text-muted">Recent</span>
          {inn.recentBalls.slice(-12).map((b, i) => (
            <BallChip key={i} v={b} size="sm" />
          ))}
        </div>
      )}
    </div>
  );
}

function InningsCard({ m, inn }: { m: MatchJSON; inn: Innings }) {
  const squad = (String(m.teamAInfo?._id) === inn.battingTeam ? m.teamAInfo : m.teamBInfo)?.players ?? [];
  const yetToBat = squad.filter((p) => !inn.batting.some((b) => b.name.toLowerCase() === p.name.toLowerCase()));
  const extrasTotal = inn.extras.wides + inn.extras.noBalls + inn.extras.byes + inn.extras.legByes + inn.extras.penalty;

  return (
    <div className="space-y-4">
      <TeamSummary m={m} inn={inn} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-surface-2">
            <tr>
              <th className="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-muted">Batter</th>
              <th className={th}>R</th>
              <th className={th}>B</th>
              <th className={th}>4s</th>
              <th className={th}>6s</th>
              <th className={cn(th, "pr-3")}>SR</th>
            </tr>
          </thead>
          <tbody>
            {inn.batting.map((b) => {
              const atCrease = b.name === inn.striker || b.name === inn.nonStriker;
              return (
                <tr key={b.name} className="border-t border-line">
                  <td className="px-3 py-2.5">
                    <div className={cn("font-semibold", atCrease && "text-pitch-600 dark:text-flood")}>
                      {b.name}
                      {b.name === inn.striker && " *"}
                    </div>
                    <div className="text-xs text-muted">{b.dismissal}</div>
                  </td>
                  <td className={cn(td, "font-bold")}>{b.runs}</td>
                  <td className={td}>{b.balls}</td>
                  <td className={td}>{b.fours}</td>
                  <td className={td}>{b.sixes}</td>
                  <td className={cn(td, "pr-3")}>{b.strikeRate.toFixed(2)}</td>
                </tr>
              );
            })}
            <tr className="border-t border-line bg-surface-2/60">
              <td className="px-3 py-2.5 font-semibold">Extras</td>
              <td colSpan={5} className="px-3 py-2.5 text-right text-xs text-muted">
                <span className="mr-2 text-sm font-bold text-fg">{extrasTotal}</span>
                (b {inn.extras.byes}, lb {inn.extras.legByes}, w {inn.extras.wides}, nb {inn.extras.noBalls}
                {inn.extras.penalty ? `, p ${inn.extras.penalty}` : ""})
              </td>
            </tr>
            <tr className="border-t border-line">
              <td className="px-3 py-3 font-bold">Total</td>
              <td colSpan={5} className="px-3 py-3 text-right">
                <span className="display text-xl font-bold">
                  {inn.runs}/{inn.wickets}
                </span>
                <span className="ml-2 text-xs text-muted">
                  ({inn.overs} Ov, RR {inn.runRate.toFixed(2)})
                </span>
              </td>
            </tr>
          </tbody>
        </table>
        {yetToBat.length > 0 && (
          <div className="border-t border-line px-3 py-2.5 text-xs">
            <span className="font-bold uppercase tracking-wide text-muted">{inn.completed ? "Did not bat" : "Yet to bat"}: </span>
            {yetToBat.map((p) => p.name).join(", ")}
          </div>
        )}
        {inn.fallOfWickets.length > 0 && (
          <div className="border-t border-line px-3 py-2.5 text-xs leading-relaxed">
            <span className="font-bold uppercase tracking-wide text-muted">Fall of wickets: </span>
            {inn.fallOfWickets.map((f) => `${f.score}-${f.wicket} (${f.batter}, ${f.over} ov)`).join(" · ")}
          </div>
        )}
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="bg-surface-2">
            <tr>
              <th className="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wide text-muted">Bowler</th>
              <th className={th}>O</th>
              <th className={th}>M</th>
              <th className={th}>R</th>
              <th className={th}>W</th>
              <th className={th}>Wd</th>
              <th className={th}>Nb</th>
              <th className={cn(th, "pr-3")}>Econ</th>
            </tr>
          </thead>
          <tbody>
            {inn.bowling.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-3 text-muted">No overs bowled yet.</td>
              </tr>
            )}
            {inn.bowling.map((b) => (
              <tr key={b.name} className="border-t border-line">
                <td className={cn("px-3 py-2.5 font-semibold", b.name === inn.currentBowler && "text-pitch-600 dark:text-flood")}>{b.name}</td>
                <td className={td}>{b.overs}</td>
                <td className={td}>{b.maidens}</td>
                <td className={td}>{b.runs}</td>
                <td className={cn(td, "font-bold")}>{b.wickets}</td>
                <td className={td}>{b.wides}</td>
                <td className={td}>{b.noBalls}</td>
                <td className={cn(td, "pr-3")}>{b.economy.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Scorecard({ m }: { m: MatchJSON }) {
  const [tab, setTab] = useState<number | null>(null);
  if (!m.innings.length) return null;
  const active = tab ?? m.currentInnings;
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {m.innings.map((inn, i) => (
          <button
            key={i}
            onClick={() => setTab(i)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
              active === i ? "bg-pitch-600 text-white" : "border border-line bg-surface text-muted hover:text-fg"
            )}
          >
            {teamName(m, inn.battingTeam, true)} · {inn.runs}/{inn.wickets}
          </button>
        ))}
      </div>
      {m.innings[active] && <InningsCard m={m} inn={m.innings[active]} />}
    </div>
  );
}

export function MatchHero({ m }: { m: MatchJSON }) {
  const inn = m.innings[m.currentInnings];
  const line = chaseLine(inn, m.oversPerInnings);
  const sides = [m.teamA, m.teamB];
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink-900 via-ink-850 to-pitch-900 p-5 text-white shadow-xl sm:p-7">
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-flood/10 blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-flood/50 to-transparent" />
      <div className="relative space-y-4">
        {sides.map((id) => {
          const inns = m.innings.filter((i) => i.battingTeam === id);
          const batting = inn && !inn.completed && inn.battingTeam === id && m.status === "live";
          return (
            <div key={id} className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <div className={cn("truncate text-base font-semibold sm:text-lg", batting ? "text-flood" : "text-white/80")}>
                  {teamName(m, id)} {batting && <span className="text-xs">●</span>}
                </div>
              </div>
              <div className="display shrink-0 text-right text-3xl font-bold tabular-nums sm:text-4xl">
                {inns.length ? (
                  inns.map((i, k) => (
                    <span key={k}>
                      {i.runs}/{i.wickets}
                      <span className="ml-1.5 text-base font-medium text-white/60">({i.overs})</span>
                    </span>
                  ))
                ) : (
                  <span className="text-base font-medium text-white/50">{m.status === "scheduled" ? "—" : "Yet to bat"}</span>
                )}
              </div>
            </div>
          );
        })}
        <div className="border-t border-white/10 pt-3 text-sm font-semibold text-flood">
          {m.status === "completed" || m.status === "abandoned" ? m.result || m.summary : line || m.summary || (m.status === "scheduled" ? "Match yet to begin" : "")}
        </div>
      </div>
    </div>
  );
}
