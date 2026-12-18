"use client";
import { useState } from "react";
import type { Innings, MatchJSON } from "@/lib/types";
import { ballsFromOvers, chaseLine, oversFromBalls, requiredRunRate, teamName } from "@/lib/cricket";
import { formatTime } from "@/lib/client";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { BallChip, Card, Segmented, TeamBadge, UnderlineTabs } from "@/components/ui/stitch";

const th = "w-9 px-1 py-2 text-right md:w-auto md:px-2 md:py-2.5 text-label-sm font-semibold uppercase text-muted";
const td = "px-1 py-2 text-right text-body-md nums md:px-2 md:py-3";

/* ---------------------------------------------------------------- summary card */

function TeamTile({ m, id, active, alt }: { m: MatchJSON; id: string; active: boolean; alt?: boolean }) {
  const info = String(m.teamAInfo?._id) === id ? m.teamAInfo : m.teamBInfo;
  const inns = m.innings.filter((i) => i.battingTeam === id);
  const last = inns[inns.length - 1];
  const cur = m.innings[m.currentInnings];
  const sub = !last
    ? m.status === "scheduled"
      ? "Yet to bat"
      : "Yet to bat"
    : last.completed
      ? "Completed innings"
      : last.target
        ? `Chasing ${last.target} • 2nd Innings`
        : "Batting • 1st Innings";
  return (
    <div className={cn("flex items-center justify-between gap-3 rounded-xl border p-3 md:col-span-5 md:gap-4 md:p-4", active ? "border-primary-border bg-primary-tint" : "border-outline bg-subtle")}>
      <div className="flex min-w-0 items-center gap-2.5 md:gap-4">
        <TeamBadge name={info?.name ?? "Team"} short={info?.shortName} alt={alt} />
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <h2 className={cn("font-headline text-headline-md leading-tight [overflow-wrap:anywhere]", active ? "text-royal-blue" : "text-ink")}>{info?.name}</h2>
            {active && cur && !cur.completed && <span className="h-2 w-2 shrink-0 rounded-full bg-turf-green" title="Batting" />}
          </div>
          <p className="text-body-sm text-muted">{sub}</p>
        </div>
      </div>
      <div className="shrink-0 text-right nums">
        {last ? (
          <>
            <p key={`${last.runs}/${last.wickets}`} className={cn("animate-score-pop font-headline text-score-sm leading-none md:text-score", active ? "text-royal-blue" : "text-ink")}>
              {last.runs}/{last.wickets}
            </p>
            <p className="mt-1 text-label-lg font-semibold text-muted">{last.overs} Overs</p>
          </>
        ) : (
          <p className="font-headline text-headline-md text-muted">—</p>
        )}
      </div>
    </div>
  );
}

/** Google-style live match header card (Stitch "Live Match Summary"). */
export function MatchSummaryCard({ m }: { m: MatchJSON }) {
  const inn = m.innings[m.currentInnings];
  const batting = inn?.battingTeam ?? m.teamA;
  const other = batting === m.teamA ? m.teamB : m.teamA;
  const rrr = requiredRunRate(inn, m.oversPerInnings);
  const finished = m.status === "completed" || m.status === "abandoned";
  const right = finished
    ? "Match completed"
    : !inn
      ? `${formatTime(m.startTime)}`
      : inn.target
        ? `2nd Innings • Target ${inn.target}`
        : m.status === "innings_break"
          ? "Innings break"
          : "1st Innings";
  const toss = m.toss.winner ? `${teamName(m, m.toss.winner)} won the toss and elected to ${m.toss.decision === "bat" ? "bat" : "field"}` : "";
  const banner = finished ? m.result || m.summary : [chaseLine(inn, m.oversPerInnings) || (m.status === "innings_break" ? m.summary : ""), toss].filter(Boolean).join(" • ") || (m.status === "scheduled" ? "Match yet to begin" : m.summary);

  return (
    <Card aria-label="Match summary" className="animate-surface-enter overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-2 bg-royal-blue px-3 py-2 text-white md:px-6 md:py-3">
        <span className="text-label-lg font-semibold text-tournament-gold">
          {site.shortName} • {m.title} • {m.oversPerInnings} Overs
        </span>
        <span className="text-body-sm text-primary-border">{right}</span>
      </div>
      <div className="grid grid-cols-1 items-center gap-2 p-2.5 md:grid-cols-12 md:gap-6 md:p-6">
        <TeamTile m={m} id={batting} active={!finished || m.winner === batting} />
        <div className="flex items-center justify-around gap-2 py-0 text-center md:col-span-2 md:py-2 md:flex-col md:justify-center">
          {inn ? (
            <>
              <span className="rounded-full border border-outline bg-subtle px-3 py-1">
                <span className="text-label-sm font-semibold uppercase text-muted">CRR</span>
                <span className="ml-1 text-title-md font-semibold nums">{inn.runRate.toFixed(2)}</span>
              </span>
              {rrr != null && (
                <span className="rounded-full border border-tournament-gold bg-gold-tint px-3 py-1 text-on-gold">
                  <span className="text-label-sm font-semibold uppercase">RRR</span>
                  <span className="ml-1 text-title-md font-semibold nums">{rrr.toFixed(2)}</span>
                </span>
              )}
            </>
          ) : (
            <span className="rounded-sm bg-subtle px-2 py-0.5 text-label-sm font-semibold text-muted">VS</span>
          )}
        </div>
        <TeamTile m={m} id={other} active={finished && m.winner === other} alt />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-t border-outline bg-subtle px-3 py-2 md:px-6 md:py-2.5">
        <p className={cn("text-body-md font-semibold md:text-title-md", finished ? "text-royal-blue" : "text-turf-text")}>{banner}</p>
        {inn && !inn.completed && (
          <div className="flex items-center gap-1.5 nums">
            <span className="mr-1 text-label-sm font-semibold uppercase text-muted">This over:</span>
            {inn.thisOver.length ? inn.thisOver.map((b, i) => <BallChip key={`${i}-${b}`} v={b} size="sm" />) : <span className="text-body-sm text-muted">—</span>}
          </div>
        )}
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- scorecard tables */

function BattingTable({ m, inn }: { m: MatchJSON; inn: Innings }) {
  const squad = (String(m.teamAInfo?._id) === inn.battingTeam ? m.teamAInfo : m.teamBInfo)?.players ?? [];
  const yetToBat = squad.filter((p) => !inn.batting.some((b) => b.name.toLowerCase() === p.name.toLowerCase()));
  const e = inn.extras;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-title-lg font-semibold text-royal-blue">{teamName(m, inn.battingTeam)} Batting</h3>
        <span className="text-body-sm text-muted nums">
          {inn.runs}/{inn.wickets} ({inn.overs} Ov)
        </span>
      </div>
      <div className="w-full overflow-x-auto rounded-xl border border-outline bg-card">
        <table className="w-full table-fixed border-collapse text-left md:min-w-[480px] md:table-auto">
          <thead>
            <tr className="border-b border-outline bg-subtle">
              <th className="w-auto px-3 py-2 text-left text-label-sm font-semibold uppercase text-muted md:px-4 md:py-2.5">Batsman</th>
              <th className={th}>R</th>
              <th className={th}>B</th>
              <th className={cn(th, "hidden sm:table-cell")}>4s</th>
              <th className={cn(th, "hidden sm:table-cell")}>6s</th>
              <th className={cn(th, "w-12 pr-2 md:pr-4")}>SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            {inn.batting.map((b) => {
              const striker = b.name === inn.striker;
              const atCrease = striker || b.name === inn.nonStriker;
              return (
                <tr key={b.name} className={striker ? "bg-primary-tint" : "bg-card"}>
                  <td className="px-3 py-2 md:px-4 md:py-3">
                    <div className="flex items-center gap-1">
                      <span className={cn("text-title-md font-semibold", atCrease ? "text-royal-blue" : "text-ink")}>
                        {b.name}
                        {striker ? " *" : ""}
                      </span>
                      {striker && <span className="hidden rounded-sm bg-tournament-gold px-1.5 md:inline py-0.5 text-label-sm font-semibold text-on-gold">Striker</span>}
                    </div>
                    <p className={cn("truncate text-label-sm md:text-body-sm", b.isOut ? "text-muted" : "text-turf-text")}>{b.dismissal}</p>
                  </td>
                  <td className={cn(td, "text-title-md font-semibold")}>{b.runs}</td>
                  <td className={cn(td, "text-muted")}>{b.balls}</td>
                  <td className={cn(td, "hidden sm:table-cell", b.fours ? "font-semibold text-turf-text" : "text-muted")}>{b.fours}</td>
                  <td className={cn(td, "hidden sm:table-cell", b.sixes ? "font-semibold text-turf-text" : "text-muted")}>{b.sixes}</td>
                  <td className={cn(td, "pr-3 md:pr-4")}>{b.strikeRate.toFixed(2)}</td>
                </tr>
              );
            })}
            <tr className="bg-subtle">
              <td className="px-4 py-3 text-title-md font-semibold">Extras</td>
              <td colSpan={5} className="px-4 py-3 text-right text-body-sm text-muted nums">
                <b className="mr-2 text-title-md text-ink">{e.wides + e.noBalls + e.byes + e.legByes + e.penalty}</b>
                (b {e.byes}, lb {e.legByes}, w {e.wides}, nb {e.noBalls}
                {e.penalty ? `, p ${e.penalty}` : ""})
              </td>
            </tr>
            <tr className="bg-card">
              <td className="px-4 py-3 text-title-md font-semibold text-royal-blue">Total</td>
              <td colSpan={5} className="px-4 py-3 text-right nums">
                <span className="font-headline text-headline-md text-royal-blue">
                  {inn.runs}/{inn.wickets}
                </span>
                <span className="ml-2 text-body-sm text-muted">
                  ({inn.overs} Ov • RR {inn.runRate.toFixed(2)} • 4s {inn.fours} • 6s {inn.sixes})
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {yetToBat.length > 0 && (
        <p className="mt-2 text-body-sm text-muted">
          <b className="font-semibold uppercase">{inn.completed ? "Did not bat" : "Yet to bat"}: </b>
          {yetToBat.map((p) => p.name).join(", ")}
        </p>
      )}
    </div>
  );
}

function BowlingTable({ m, inn }: { m: MatchJSON; inn: Innings }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-title-lg font-semibold text-royal-blue">{teamName(m, inn.bowlingTeam)} Bowling</h3>
      </div>
      <div className="w-full overflow-x-auto rounded-xl border border-outline bg-card">
        <table className="w-full table-fixed border-collapse text-left md:min-w-[480px] md:table-auto">
          <thead>
            <tr className="border-b border-outline bg-subtle">
              <th className="w-auto px-3 py-2 text-left text-label-sm font-semibold uppercase text-muted md:px-4 md:py-2.5">Bowler</th>
              <th className={th}>O</th>
              <th className={th}>M</th>
              <th className={th}>R</th>
              <th className={th}>W</th>
              <th className={cn(th, "hidden sm:table-cell")}>Wd</th>
              <th className={cn(th, "hidden sm:table-cell")}>Nb</th>
              <th className={cn(th, "w-12 pr-2 md:pr-4")}>Econ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            {inn.bowling.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-4 text-body-md text-muted">
                  No overs bowled yet.
                </td>
              </tr>
            )}
            {inn.bowling.map((b) => {
              const now = b.name === inn.currentBowler;
              return (
                <tr key={b.name} className={now ? "bg-primary-tint" : "bg-card"}>
                  <td className="px-3 py-2 md:px-4 md:py-3">
                    <span className={cn("block truncate text-body-md font-semibold md:inline md:text-title-md", now ? "text-royal-blue" : "text-ink")}>{b.name}</span>
                    {now && <span className="ml-1 hidden rounded-sm bg-tournament-gold px-1.5 py-0.5 text-label-sm font-semibold text-on-gold md:inline">Bowling</span>}
                  </td>
                  <td className={td}>{b.overs}</td>
                  <td className={cn(td, "text-muted")}>{b.maidens}</td>
                  <td className={td}>{b.runs}</td>
                  <td className={cn(td, "text-title-md font-semibold", b.wickets ? "text-royal-blue" : "")}>{b.wickets}</td>
                  <td className={cn(td, "hidden text-muted sm:table-cell")}>{b.wides}</td>
                  <td className={cn(td, "hidden text-muted sm:table-cell")}>{b.noBalls}</td>
                  <td className={cn(td, "pr-3 md:pr-4")}>{b.economy.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- ball by ball */

function describe(label: string) {
  const w = label.includes("W");
  const base = label.replace("+W", "").replace(/^W$/, "0");
  let text: string;
  if (/^(\d*)wd$/.test(base)) {
    const n = Number(base.replace("wd", "") || 1);
    text = n > 1 ? `Wide • ${n} runs` : "Wide";
  } else if (base.startsWith("nb")) {
    const n = Number(base.slice(2) || 0);
    text = n ? `No ball • ${n} off the bat` : "No ball";
  } else if (base.endsWith("lb")) text = `${base.replace("lb", "")} leg bye${base === "1lb" ? "" : "s"}`;
  else if (base.endsWith("b")) text = `${base.replace("b", "")} bye${base === "1b" ? "" : "s"}`;
  else if (base === "4") text = "FOUR!";
  else if (base === "6") text = "SIX!";
  else if (base === "0") text = "Dot ball";
  else text = `${base} run${base === "1" ? "" : "s"}`;
  return w ? `WICKET!${base === "0" ? "" : ` (${text})`}` : text;
}

/** Ball-by-ball feed built from the innings' recorded deliveries (newest first). */
function BallByBall({ inn }: { inn: Innings }) {
  // Walk back from the current legal-ball count: extras share the number of the next legal ball.
  const items: { label: string; over: string }[] = [];
  for (let i = inn.recentBalls.length - 1, legal = inn.balls; i >= 0; i--) {
    const label = inn.recentBalls[i];
    const isLegal = !/wd|nb/.test(label);
    const n = isLegal ? legal : legal + 1;
    if (isLegal) legal -= 1;
    items.push({ label, over: n > 0 ? `${Math.floor((n - 1) / 6)}.${((n - 1) % 6) + 1}` : "0.1" });
  }
  if (!items.length) return <p className="text-body-md text-muted">Deliveries appear here as they are bowled.</p>;
  return (
    <ol className="flex flex-col gap-3">
      {items.map((it, i) => {
        const w = it.label.includes("W");
        const boundary = /^(4|6)$|nb[46]/.test(it.label);
        return (
          <li
            key={`${i}-${it.label}`}
            className={cn(
              "flex animate-surface-enter items-start gap-4 rounded-xl border p-4",
              w ? "border-danger bg-danger-tint" : boundary ? "border-turf-green bg-turf-tint" : "border-outline bg-subtle"
            )}
          >
            <span className={cn("shrink-0 rounded-lg px-2.5 py-1 font-mono text-label-lg nums", w ? "bg-danger text-white" : boundary ? "bg-turf-green text-white" : "border border-outline bg-card")}>
              {it.over}
            </span>
            <div className="flex flex-1 items-center justify-between gap-3">
              <p className={cn("text-title-md font-semibold", w ? "text-danger" : boundary ? "text-turf-text" : "text-ink")}>{describe(it.label)}</p>
              <BallChip v={it.label} size="sm" />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------------- summary tab */

function SummaryPanel({ m }: { m: MatchJSON }) {
  const inn = m.innings[m.currentInnings];
  const lastFow = inn?.fallOfWickets[inn.fallOfWickets.length - 1];
  const pRuns = inn ? inn.runs - (lastFow?.score ?? 0) : 0;
  const pBalls = inn ? inn.balls - (lastFow ? ballsFromOvers(lastFow.over) : 0) : 0;
  const crease = inn ? [inn.striker, inn.nonStriker].map((n) => inn.batting.find((b) => b.name === n)).filter(Boolean) : [];
  const tile = "rounded-xl border border-outline bg-subtle p-4";
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {inn && !inn.completed && (
        <div className={tile}>
          <h3 className="mb-2 text-title-md font-semibold text-royal-blue">Current Partnership</h3>
          <p className="font-headline text-headline-lg nums">
            {pRuns} runs <span className="font-body text-body-md font-normal text-muted">({pBalls} balls)</span>
          </p>
          {crease.length > 0 && (
            <p className="mt-1 text-body-sm text-muted nums">{crease.map((b) => `${b!.name} ${b!.runs} (${b!.balls})`).join(" • ")}</p>
          )}
        </div>
      )}
      {m.innings.map((i, k) => (
        <div key={k} className={tile}>
          <h3 className="mb-2 text-title-md font-semibold text-royal-blue">Fall of Wickets — {teamName(m, i.battingTeam)}</h3>
          <p className="text-body-md nums">{i.fallOfWickets.length ? i.fallOfWickets.map((f) => `${f.wicket}-${f.score} (${f.over})`).join(" • ") : "No wickets yet"}</p>
        </div>
      ))}
      <div className={tile}>
        <h3 className="mb-2 text-title-md font-semibold text-royal-blue">Match Info</h3>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-body-md">
          <dt className="text-muted">Start</dt>
          <dd>{formatTime(m.startTime)}</dd>
          <dt className="text-muted">Venue</dt>
          <dd>{m.venue}</dd>
          <dt className="text-muted">Format</dt>
          <dd>
            {m.oversPerInnings} overs • {m.playersPerSide} a side
          </dd>
          <dt className="text-muted">Toss</dt>
          <dd>{m.toss.winner ? `${teamName(m, m.toss.winner)}, chose to ${m.toss.decision}` : "Yet to happen"}</dd>
        </dl>
      </div>
      <div className={tile}>
        <h3 className="mb-2 text-title-md font-semibold text-royal-blue">Squads</h3>
        {[m.teamAInfo, m.teamBInfo].map((t) => (
          <p key={t?._id} className="text-body-sm text-muted">
            <b className="text-ink">{t?.name}:</b> {t?.players.map((p) => p.name).join(", ") || "—"}
          </p>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- tabs wrapper */

type Tab = "scorecard" | "balls" | "summary";

export function MatchTabs({ m }: { m: MatchJSON }) {
  const [tab, setTab] = useState<Tab>(m.innings.length ? "scorecard" : "summary");
  const [innTab, setInnTab] = useState<string | null>(null);
  const inningsIdx = Number(innTab ?? m.currentInnings);
  const inn = m.innings[inningsIdx];
  const current = m.innings[m.currentInnings];
  return (
    <Card className="overflow-hidden">
      <UnderlineTabs
        label="Match scorecard sections"
        value={tab}
        onChange={setTab}
        items={[
          { value: "scorecard", label: "Scorecard" },
          { value: "balls", label: "Ball-by-Ball" },
          { value: "summary", label: "Summary" },
        ]}
      />
      <div key={tab} className="flex animate-surface-enter flex-col gap-4 p-3 md:gap-6 md:p-6">
        {tab === "scorecard" &&
          (inn ? (
            <>
              {m.innings.length > 1 && (
                <Segmented
                  label="Innings"
                  value={String(inningsIdx)}
                  onChange={setInnTab}
                  items={m.innings.map((i, k) => ({ value: String(k), label: `${teamName(m, i.battingTeam, true)} ${i.runs}/${i.wickets}` }))}
                />
              )}
              <BattingTable m={m} inn={inn} />
              <BowlingTable m={m} inn={inn} />
              {inn.fallOfWickets.length > 0 && (
                <p className="text-body-sm text-muted nums">
                  <b className="font-semibold uppercase">Fall of wickets: </b>
                  {inn.fallOfWickets.map((f) => `${f.wicket}-${f.score} (${f.batter}, ${f.over} ov)`).join(" • ")}
                </p>
              )}
            </>
          ) : (
            <p className="text-body-md text-muted">The scorecard appears once the first ball is bowled.</p>
          ))}
        {tab === "balls" &&
          (current ? (
            <>
              <p className="text-body-sm text-muted">
                {teamName(m, current.battingTeam)} innings • last {Math.min(current.recentBalls.length, 24)} deliveries • {current.overs} overs ({oversFromBalls(current.balls)} legal)
              </p>
              <BallByBall inn={current} />
            </>
          ) : (
            <p className="text-body-md text-muted">Ball-by-ball updates start with the first delivery.</p>
          ))}
        {tab === "summary" && <SummaryPanel m={m} />}
      </div>
    </Card>
  );
}

/** Full broadcast view: summary card + tabs. Used by Live Score and the match page. */
export function MatchBroadcast({ m }: { m: MatchJSON }) {
  return (
    <>
      <MatchSummaryCard m={m} />
      <MatchTabs key={m._id} m={m} />
    </>
  );
}
