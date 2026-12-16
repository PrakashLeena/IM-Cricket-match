"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, Flag, Loader2, Play, Square, Undo2, Wrench } from "lucide-react";
import { cn, useMatch } from "@/lib/client";
import { teamName } from "@/lib/cricket";
import { DISMISSAL_KINDS, type DismissalKind } from "@/lib/site";
import type { Innings, MatchJSON } from "@/lib/types";
import { Alert } from "@/components/forms/SquadEditor";
import { LivePanel, MatchHero, Scorecard } from "@/components/match/Scorecard";
import { useAdmin } from "./AdminGate";

type Extra = "none" | "wide" | "noball" | "bye" | "legbye";
const EXTRAS: { id: Extra; label: string }[] = [
  { id: "none", label: "Normal" },
  { id: "wide", label: "Wide" },
  { id: "noball", label: "No ball" },
  { id: "bye", label: "Bye" },
  { id: "legbye", label: "Leg bye" },
];

function squadOf(m: MatchJSON, teamId: string) {
  return (String(m.teamAInfo?._id) === teamId ? m.teamAInfo : m.teamBInfo)?.players ?? [];
}

function PlayerSelect({ label, value, options, onChange, disabled }: { label: string; value: string | null; options: { name: string; note?: string; disabled?: boolean }[]; onChange: (v: string) => void; disabled?: boolean }) {
  const [custom, setCustom] = useState(false);
  return (
    <div>
      <label className="label">{label}</label>
      {custom ? (
        <input
          className="input"
          placeholder="Type a name, press Enter"
          autoFocus
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.currentTarget.value.trim()) {
              e.preventDefault();
              onChange(e.currentTarget.value.trim());
              setCustom(false);
            }
          }}
          onBlur={() => setCustom(false)}
        />
      ) : (
        <select
          className={cn("input", !value && "border-amber-500/60")}
          value={value ?? ""}
          disabled={disabled}
          onChange={(e) => (e.target.value === "__custom" ? setCustom(true) : onChange(e.target.value))}
        >
          <option value="">Select…</option>
          {options.map((o) => (
            <option key={o.name} value={o.name} disabled={o.disabled}>
              {o.name} {o.note ? `· ${o.note}` : ""}
            </option>
          ))}
          <option value="__custom">+ Other player…</option>
        </select>
      )}
    </div>
  );
}

export function ScoringConsole() {
  const { id } = useParams<{ id: string }>();
  const { call } = useAdmin();
  const { data, mutate, isLoading } = useMatch(id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [extra, setExtra] = useState<Extra>("none");
  const [wicketOpen, setWicketOpen] = useState(false);
  const [wk, setWk] = useState<{ kind: DismissalKind; playerOut: string; fielder: string; runs: number }>({ kind: "bowled", playerOut: "", fielder: "", runs: 0 });
  const [manual, setManual] = useState(false);
  const [toss, setToss] = useState<{ winner: string; decision: "bat" | "bowl" }>({ winner: "", decision: "bat" });
  const [fix, setFix] = useState({ runs: "", wickets: "", overs: "" });

  if (isLoading || !data) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted" />;
  const m = data.match;
  const inn: Innings | undefined = m.innings[m.currentInnings];
  const finished = m.status === "completed" || m.status === "abandoned";

  async function act(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const r = await call<{ match: MatchJSON }>(`/api/admin/matches/${id}/score`, { method: "POST", body });
      mutate({ match: r.match }, { revalidate: false });
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveToss() {
    setBusy(true);
    setError("");
    try {
      const r = await call<{ match: MatchJSON }>(`/api/admin/matches/${id}`, { method: "PATCH", body: { toss: toss } });
      mutate({ match: r.match }, { revalidate: false });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const ball = async (runs: number) => {
    if (await act({ type: "ball", runs, extra })) setExtra("none");
  };

  const batting = inn ? squadOf(m, inn.battingTeam) : [];
  const bowling = inn ? squadOf(m, inn.bowlingTeam) : [];
  const batterOpts = (slot: "striker" | "nonStriker") => {
    const other = slot === "striker" ? inn?.nonStriker : inn?.striker;
    const names = new Set([...batting.map((p) => p.name), ...(inn?.batting.map((b) => b.name) ?? [])]);
    return [...names].map((name) => {
      const b = inn?.batting.find((x) => x.name === name);
      return { name, note: b ? (b.isOut ? "out" : `${b.runs}(${b.balls})`) : undefined, disabled: b?.isOut || name === other };
    });
  };
  const bowlerOpts = [...new Set([...bowling.map((p) => p.name), ...(inn?.bowling.map((b) => b.name) ?? [])])].map((name) => {
    const b = inn?.bowling.find((x) => x.name === name);
    return { name, note: b ? `${b.overs}-${b.maidens}-${b.runs}-${b.wickets}` : undefined, disabled: name === inn?.lastOverBowler && inn.balls % 6 === 0 };
  });
  const ready = inn && !inn.completed && inn.striker && inn.nonStriker && inn.currentBowler;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/admin" className="flex items-center gap-1 text-sm font-semibold text-muted hover:text-fg">
          <ArrowLeft className="h-4 w-4" /> All matches
        </Link>
        <Link href={`/matches/${id}`} className="text-sm font-semibold text-pitch-600 dark:text-flood" target="_blank">
          Public view ↗
        </Link>
      </div>
      <MatchHero m={m} />
      {error && <Alert>{error}</Alert>}

      {/* ---------- Pre-match / between innings ---------- */}
      {!inn && !finished && (
        <div className="card space-y-4 p-4">
          <h2 className="font-bold">Toss &amp; start</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <select className="input" value={toss.winner || m.toss.winner || ""} onChange={(e) => setToss({ ...toss, winner: e.target.value })}>
              <option value="">Toss winner…</option>
              <option value={m.teamA}>{m.teamAInfo?.name}</option>
              <option value={m.teamB}>{m.teamBInfo?.name}</option>
            </select>
            <select className="input" value={toss.decision} onChange={(e) => setToss({ ...toss, decision: e.target.value as "bat" | "bowl" })}>
              <option value="bat">Chose to bat</option>
              <option value="bowl">Chose to bowl</option>
            </select>
            <button className="btn-ghost" disabled={busy || !toss.winner} onClick={saveToss}>
              Save toss
            </button>
          </div>
          <p className="text-sm text-muted">{m.toss.winner ? m.summary : "Without a toss, Team A bats first."}</p>
          <button className="btn-primary w-full" disabled={busy} onClick={() => act({ type: "start_innings" })}>
            <Play className="h-4 w-4" /> Start 1st innings
          </button>
        </div>
      )}
      {inn?.completed && m.currentInnings === 0 && !finished && (
        <div className="card space-y-3 p-4 text-center">
          <p className="font-semibold">
            Innings break — {teamName(m, inn.bowlingTeam)} need {inn.runs + 1} to win
          </p>
          <button className="btn-primary w-full" disabled={busy} onClick={() => act({ type: "start_innings" })}>
            <Play className="h-4 w-4" /> Start 2nd innings
          </button>
        </div>
      )}

      {/* ---------- Live scoring ---------- */}
      {inn && !inn.completed && !finished && (
        <>
          <div className="card grid gap-3 p-4 sm:grid-cols-3">
            <PlayerSelect label="Striker *" value={inn.striker} options={batterOpts("striker")} onChange={(v) => act({ type: "set_crease", striker: v })} disabled={busy} />
            <PlayerSelect label="Non-striker" value={inn.nonStriker} options={batterOpts("nonStriker")} onChange={(v) => act({ type: "set_crease", nonStriker: v })} disabled={busy} />
            <PlayerSelect label="Bowler" value={inn.currentBowler} options={bowlerOpts} onChange={(v) => act({ type: "set_crease", bowler: v })} disabled={busy} />
          </div>

          <div className={cn("card space-y-3 p-4", !ready && "opacity-60")}>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {EXTRAS.map((e) => (
                <button
                  key={e.id}
                  onClick={() => setExtra(e.id)}
                  className={cn("shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold", extra === e.id ? "bg-amber-500 text-black" : "border border-line text-muted")}
                >
                  {e.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {[0, 1, 2, 3, 4, 6, 5].map((r) => (
                <button
                  key={r}
                  disabled={!ready || busy}
                  onClick={() => ball(r)}
                  className={cn(
                    "display h-14 rounded-2xl text-2xl font-bold transition active:scale-95 disabled:opacity-40",
                    r === 4 ? "bg-sky-600 text-white" : r === 6 ? "bg-violet-600 text-white" : "border border-line bg-surface-2"
                  )}
                >
                  {r === 0 && extra === "none" ? "•" : r}
                </button>
              ))}
              <button
                disabled={!ready || busy}
                onClick={() => {
                  setWk({ kind: extra === "none" ? "bowled" : "run out", playerOut: inn.striker ?? "", fielder: "", runs: 0 });
                  setWicketOpen(true);
                }}
                className="display h-14 rounded-2xl bg-ball text-2xl font-bold text-white transition active:scale-95 disabled:opacity-40"
              >
                W
              </button>
            </div>
            {extra !== "none" && (
              <p className="text-xs text-muted">
                {extra === "wide" && "Wide: 1 run is added automatically; tap the number of extra runs taken (usually 0)."}
                {extra === "noball" && "No-ball: 1 run is added automatically; tap the runs scored off the bat."}
                {(extra === "bye" || extra === "legbye") && "Tap the number of byes/leg byes run."}
              </p>
            )}
            {!ready && <p className="text-xs font-semibold text-amber-600">Select striker, non-striker and bowler to score.</p>}

            {wicketOpen && (
              <div className="space-y-3 rounded-xl border border-ball/40 bg-ball/5 p-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">How out</label>
                    <select className="input" value={wk.kind} onChange={(e) => setWk({ ...wk, kind: e.target.value as DismissalKind })}>
                      {DISMISSAL_KINDS.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Batter out</label>
                    <select className="input" value={wk.playerOut} onChange={(e) => setWk({ ...wk, playerOut: e.target.value })}>
                      {[inn.striker, inn.nonStriker].filter(Boolean).map((n) => (
                        <option key={n!}>{n}</option>
                      ))}
                    </select>
                  </div>
                  {["caught", "run out", "stumped"].includes(wk.kind) && (
                    <div>
                      <label className="label">Fielder</label>
                      <select className="input" value={wk.fielder} onChange={(e) => setWk({ ...wk, fielder: e.target.value })}>
                        <option value="">—</option>
                        {bowling.map((p) => (
                          <option key={p._id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  {wk.kind === "run out" && (
                    <div>
                      <label className="label">Runs completed</label>
                      <input className="input" type="number" min={0} max={6} value={wk.runs} onChange={(e) => setWk({ ...wk, runs: Number(e.target.value) })} />
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn-danger"
                    disabled={busy}
                    onClick={async () => {
                      const ok = await act({ type: "ball", runs: wk.runs, extra, wicket: { kind: wk.kind, playerOut: wk.playerOut, fielder: wk.fielder || undefined } });
                      if (ok) {
                        setWicketOpen(false);
                        setExtra("none");
                      }
                    }}
                  >
                    Confirm wicket
                  </button>
                  <button className="btn-ghost" onClick={() => setWicketOpen(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ---------- Controls ---------- */}
      {m.innings.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" disabled={busy} onClick={() => act({ type: "undo" })}>
            <Undo2 className="h-4 w-4" /> Undo
          </button>
          {inn && !inn.completed && (
            <>
              <button className="btn-ghost" disabled={busy} onClick={() => act({ type: "swap_strike" })}>
                <ArrowLeftRight className="h-4 w-4" /> Swap strike
              </button>
              <button className="btn-ghost" disabled={busy} onClick={() => confirm("End this innings now?") && act({ type: "end_innings" })}>
                <Square className="h-4 w-4" /> End innings
              </button>
            </>
          )}
          {!finished && (
            <button className="btn-ghost" disabled={busy} onClick={() => confirm("Finish the match and calculate the result?") && act({ type: "finish" })}>
              <Flag className="h-4 w-4" /> Finish match
            </button>
          )}
          <button className="btn-ghost ml-auto" onClick={() => setManual(!manual)}>
            <Wrench className="h-4 w-4" /> Correction
          </button>
          {busy && <Loader2 className="h-5 w-5 animate-spin self-center text-muted" />}
        </div>
      )}

      {manual && inn && (
        <form
          className="card grid gap-3 p-4 sm:grid-cols-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const team: Record<string, unknown> = {};
            if (fix.runs !== "") team.runs = Number(fix.runs);
            if (fix.wickets !== "") team.wickets = Number(fix.wickets);
            if (fix.overs !== "") team.overs = fix.overs;
            if (await act({ type: "manual", team })) setFix({ runs: "", wickets: "", overs: "" });
          }}
        >
          <input className="input" placeholder={`Runs (${inn.runs})`} inputMode="numeric" value={fix.runs} onChange={(e) => setFix({ ...fix, runs: e.target.value })} />
          <input className="input" placeholder={`Wickets (${inn.wickets})`} inputMode="numeric" value={fix.wickets} onChange={(e) => setFix({ ...fix, wickets: e.target.value })} />
          <input className="input" placeholder={`Overs (${inn.overs})`} value={fix.overs} onChange={(e) => setFix({ ...fix, overs: e.target.value })} />
          <button className="btn-primary" disabled={busy}>
            Apply correction
          </button>
          <p className="text-xs text-muted sm:col-span-4">
            Overwrites the current innings totals. Player-level corrections are available via the AI assistant or the MCP <code>update_live_score</code> tool (action &quot;set&quot;).
          </p>
        </form>
      )}

      <LivePanel m={m} />
      <Scorecard m={m} />
    </div>
  );
}
