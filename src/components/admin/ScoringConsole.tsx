"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, ExternalLink, Flag, Play, Square, Undo2, Wrench } from "lucide-react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { rememberMatch, trackWrite, useMatch } from "@/lib/client";
import { cn } from "@/lib/cn";
import { teamName } from "@/lib/cricket";
import { DISMISSAL_KINDS, MATCH_STATUSES, type DismissalKind } from "@/lib/site";
import type { Innings, MatchJSON } from "@/lib/types";
import { MatchTabs } from "@/components/match/Scorecard";
import { Alert, BallChip, Button, Card, Field, Input, PageTitle, Segmented, Select, Spinner } from "@/components/ui/stitch";
import { useAdmin } from "./AdminGate";

type Extra = "none" | "wide" | "noball" | "bye" | "legbye";
const EXTRA_HELP: Record<Extra, string> = {
  none: "Tap the runs scored off the bat.",
  wide: "Wide: 1 run is added automatically — tap any extra runs taken (e.g. 4 for wide + boundary).",
  noball: "No-ball: 1 run is added automatically — tap the runs scored off the bat.",
  bye: "Tap the number of byes run.",
  legbye: "Tap the number of leg byes run.",
};
const CUSTOM = "__custom";
const statusLabel = (s: string) => s.replace("_", " ").replace(/^./, (c) => c.toUpperCase());

function squadOf(m: MatchJSON, teamId: string) {
  return (String(m.teamAInfo?._id) === teamId ? m.teamAInfo : m.teamBInfo)?.players ?? [];
}

type Opt = { value: string; label: string; disabled?: boolean };

/** Squad dropdown with a free-text "other player" escape hatch. */
function PlayerPicker({ label, value, options, onChange, disabled }: { label: string; value: string | null; options: Opt[]; onChange: (v: string) => void; disabled?: boolean }) {
  const [custom, setCustom] = useState<string | null>(null);
  return (
    <Field label={label} hint={custom !== null ? "Press Enter to confirm" : undefined}>
      {custom !== null ? (
        <Input
          autoFocus
          placeholder="Type a name"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (custom.trim()) onChange(custom.trim());
              setCustom(null);
            }
            if (e.key === "Escape") setCustom(null);
          }}
          onBlur={() => setCustom(null)}
        />
      ) : (
        <Select
          value={value ?? ""}
          disabled={disabled}
          placeholder="Select player…"
          className={cn(!value && "border-tournament-gold bg-gold-tint")}
          onChange={(e) => (e.target.value === CUSTOM ? setCustom("") : e.target.value && onChange(e.target.value))}
          options={[...options, { value: CUSTOM, label: "+ Other player…" }]}
        />
      )}
    </Field>
  );
}

export function ScoringConsole() {
  const { id } = useParams<{ id: string }>();
  const { call } = useAdmin();
  const { data, mutate, isLoading } = useMatch(id, { fresh: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [extra, setExtra] = useState<Extra>("none");
  const [wicketOpen, setWicketOpen] = useState(false);
  const [wk, setWk] = useState<{ kind: DismissalKind; playerOut: string; fielder: string; runs: string }>({ kind: "bowled", playerOut: "", fielder: "", runs: "0" });
  const [toss, setToss] = useState<{ winner: string; decision: "bat" | "bowl" }>({ winner: "", decision: "bat" });
  const [fixOpen, setFixOpen] = useState(false);
  const [fix, setFix] = useState({ runs: "", wickets: "", overs: "" });
  const [confirm, setConfirm] = useState<null | "end" | "finish">(null);

  if (isLoading || !data) return <Spinner className="py-16" />;
  const m = data.match;
  const inn: Innings | undefined = m.innings[m.currentInnings];
  const finished = m.status === "completed" || m.status === "abandoned";

  async function run<T>(fn: () => Promise<T>) {
    setBusy(true);
    setError("");
    try {
      return await fn();
    } catch (e) {
      setError((e as Error).message);
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  const act = (body: Record<string, unknown>) =>
    run(async () => {
      const r = await trackWrite(() => call<{ match: MatchJSON }>(`/api/admin/matches/${id}/score`, { method: "POST", body }));
      mutate({ match: rememberMatch(r.match) }, { revalidate: false });
      navigator.vibrate?.(12);
      return true;
    });
  const patch = (body: Record<string, unknown>) =>
    run(async () => {
      const r = await trackWrite(() => call<{ match: MatchJSON }>(`/api/admin/matches/${id}`, { method: "PATCH", body }));
      mutate({ match: rememberMatch(r.match) }, { revalidate: false });
      return true;
    });

  const ball = async (runs: number, kind: Extra = extra) => {
    if (await act({ type: "ball", runs, extra: kind })) setExtra("none");
  };

  const batting = inn ? squadOf(m, inn.battingTeam) : [];
  const bowling = inn ? squadOf(m, inn.bowlingTeam) : [];
  const batterOpts = (slot: "striker" | "nonStriker"): Opt[] => {
    const other = slot === "striker" ? inn?.nonStriker : inn?.striker;
    const names = new Set([...batting.map((p) => p.name), ...(inn?.batting.map((b) => b.name) ?? [])]);
    return [...names].map((name) => {
      const b = inn?.batting.find((x) => x.name === name);
      return { value: name, label: b ? `${name} — ${b.isOut ? "out " : ""}${b.runs} (${b.balls})` : name, disabled: b?.isOut || name === other };
    });
  };
  const bowlerOpts: Opt[] = [...new Set([...bowling.map((p) => p.name), ...(inn?.bowling.map((b) => b.name) ?? [])])].map((name) => {
    const b = inn?.bowling.find((x) => x.name === name);
    const blocked = name === inn?.lastOverBowler && (inn?.balls ?? 0) % 6 === 0;
    return { value: name, label: `${name}${b ? ` — ${b.overs}-${b.maidens}-${b.runs}-${b.wickets}` : ""}${blocked ? " (bowled last over)" : ""}`, disabled: blocked };
  });
  const ready = Boolean(inn && !inn.completed && inn.striker && inn.nonStriker && inn.currentBowler);
  const striker = inn?.batting.find((b) => b.name === inn.striker);
  const bowler = inn?.bowling.find((b) => b.name === (inn.currentBowler || inn.lastOverBowler));
  const scoreBtn = "rounded-lg py-4 font-headline text-headline-lg nums transition-colors duration-[120ms] active:scale-95 disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" href="/admin" icon={<ArrowLeft className="h-4 w-4" />}>
          All matches
        </Button>
        <a href={`/matches/${id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-label-lg font-semibold text-royal-blue hover:text-sky-blue">
          Public view <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <PageTitle
        title="Live Scoring Console"
        subtitle="Tap any ball outcome to recalculate team score, batsman SR and bowler economy in real time."
        actions={
          <label className="flex items-center gap-2">
            <span className="text-label-sm font-semibold uppercase text-muted">Status:</span>
            <Select
              aria-label="Match status"
              className="w-auto py-1.5 font-semibold text-royal-blue"
              value={m.status}
              disabled={busy}
              onChange={(e) => patch({ status: e.target.value })}
              options={MATCH_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))}
            />
          </label>
        }
      />

      {/* Scoreboard strip */}
      <section className="grid animate-surface-enter grid-cols-1 items-center gap-6 rounded-xl bg-royal-blue p-6 text-white shadow-sm md:grid-cols-3">
        <div>
          <span className="text-label-sm font-semibold uppercase text-tournament-gold">
            {inn ? (inn.completed ? "Innings complete" : "Batting") : "Not started"} • {m.title}
          </span>
          <h2 className="mt-1 font-headline text-headline-lg text-white">{inn ? teamName(m, inn.battingTeam) : `${m.teamAInfo?.name} vs ${m.teamBInfo?.name}`}</h2>
        </div>
        <div className="text-left nums md:text-center">
          <p key={inn ? `${inn.runs}/${inn.wickets}` : "0"} className="animate-score-pop font-headline text-score leading-none text-tournament-gold">
            {inn ? `${inn.runs}/${inn.wickets}` : "—"}
          </p>
          <p className="mt-1 text-label-lg font-semibold text-primary-border">
            {inn ? `${inn.overs} Overs • CRR ${inn.runRate.toFixed(2)}${inn.target ? ` • Target ${inn.target}` : ""}` : `${m.oversPerInnings} overs per side`}
          </p>
        </div>
        <div className="flex flex-col gap-1 nums md:items-end">
          <p className="text-body-md text-white">
            Striker: <strong>{striker ? `${striker.name}* ${striker.runs} (${striker.balls})` : "—"}</strong>
            {striker && ` • SR ${striker.strikeRate.toFixed(2)}`}
          </p>
          <p className="text-body-sm text-primary-border">
            Bowler: {bowler ? `${bowler.name} ${bowler.overs}-${bowler.maidens}-${bowler.runs}-${bowler.wickets} • Econ ${bowler.economy.toFixed(2)}` : "—"}
          </p>
          {inn && !inn.completed && (
            <span className="mt-1 flex items-center gap-1">
              {inn.thisOver.map((b, i) => (
                <BallChip key={`${i}-${b}`} v={b} size="sm" />
              ))}
            </span>
          )}
        </div>
      </section>

      {error && <Alert>{error}</Alert>}
      {finished && <Alert kind="success">{m.result || "Match completed."} Use Undo if the last action was a mistake.</Alert>}

      {/* Pre-match: toss & start */}
      {!inn && !finished && (
        <Card className="flex animate-surface-enter flex-col gap-4 p-6">
          <h2 className="border-b border-outline pb-1 font-headline text-headline-md text-royal-blue">Toss &amp; Start</h2>
          <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[1fr_1fr_auto]">
            <Field label="Toss winner">
              <Select
                value={toss.winner || m.toss.winner || ""}
                onChange={(e) => setToss({ ...toss, winner: e.target.value })}
                placeholder="Select team…"
                options={[
                  { value: m.teamA, label: m.teamAInfo?.name ?? "Team A" },
                  { value: m.teamB, label: m.teamBInfo?.name ?? "Team B" },
                ]}
              />
            </Field>
            <Field label="Elected to">
              <Select value={toss.decision} onChange={(e) => setToss({ ...toss, decision: e.target.value as "bat" | "bowl" })} options={[{ value: "bat", label: "Bat first" }, { value: "bowl", label: "Field first" }]} />
            </Field>
            <Button variant="secondary" disabled={busy || !toss.winner} onClick={() => patch({ toss })}>
              Save toss
            </Button>
          </div>
          <p className="text-body-md text-muted">{m.toss.winner ? m.summary : "Without a toss, Team A bats first."}</p>
          <Button size="lg" block loading={busy} icon={<Play className="h-4 w-4" />} onClick={() => act({ type: "start_innings" })}>
            Start 1st innings
          </Button>
        </Card>
      )}

      {inn?.completed && m.currentInnings === 0 && !finished && (
        <Card className="flex animate-surface-enter flex-wrap items-center justify-between gap-3 border-tournament-gold bg-gold-tint p-4">
          <p className="text-title-md font-semibold text-on-gold">
            Innings break — {teamName(m, inn.bowlingTeam)} need {inn.runs + 1} to win
          </p>
          <Button loading={busy} icon={<Play className="h-4 w-4" />} onClick={() => act({ type: "start_innings" })}>
            Start 2nd innings
          </Button>
        </Card>
      )}

      {/* Live scoring */}
      {inn && !inn.completed && !finished && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className={cn("flex flex-col gap-4 p-6 lg:col-span-7", !ready && "opacity-80")}>
            <div className="flex items-center justify-between border-b border-outline pb-1">
              <h2 className="font-headline text-headline-md text-royal-blue">Ball Outcome</h2>
              <Button variant="tint" size="sm" disabled={busy} icon={<ArrowLeftRight className="h-4 w-4" />} onClick={() => act({ type: "swap_strike" })}>
                Swap Strike
              </Button>
            </div>
            <Segmented
              label="Delivery type"
              value={extra}
              onChange={setExtra}
              items={[
                { value: "none", label: "Normal" },
                { value: "wide", label: "Wide +" },
                { value: "noball", label: "No ball +" },
                { value: "bye", label: "Bye" },
                { value: "legbye", label: "Leg bye" },
              ]}
            />
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2, 3, 4, 6].map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={!ready || busy}
                  onClick={() => ball(r)}
                  aria-label={`${r} run${r === 1 ? "" : "s"}${extra !== "none" ? ` (${extra})` : ""}`}
                  className={cn(
                    scoreBtn,
                    r === 4 ? "bg-turf-green text-white hover:bg-turf-text" : r === 6 ? "bg-tournament-gold text-on-gold hover:bg-bright-gold" : "border border-outline bg-subtle text-ink hover:bg-primary-tint"
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <Button variant="tint" size="lg" disabled={!ready || busy} onClick={() => ball(0, "wide")}>
                Wide (+1)
              </Button>
              <Button variant="tint" size="lg" disabled={!ready || busy} onClick={() => ball(0, "noball")}>
                No Ball (+1)
              </Button>
              <Button
                variant="danger"
                size="lg"
                disabled={!ready || busy}
                onClick={() => {
                  setWk({ kind: extra === "none" ? "bowled" : "run out", playerOut: inn.striker ?? "", fielder: "", runs: "0" });
                  setWicketOpen(true);
                }}
              >
                Wicket
              </Button>
            </div>
            <p className="text-body-sm text-muted">{ready ? EXTRA_HELP[extra] : "Select the striker, non-striker and bowler to start scoring."}</p>
            <div className="flex items-center gap-2">
              <span className="text-label-sm font-semibold uppercase text-muted">5 runs?</span>
              <Button variant="ghost" size="sm" disabled={!ready || busy} onClick={() => ball(5)}>
                Record 5
              </Button>
            </div>

            {wicketOpen && (
              <div className="flex animate-surface-enter flex-col gap-3 rounded-xl border border-danger bg-danger-tint p-4">
                <h3 className="text-title-lg font-semibold text-danger">Wicket</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <Field label="How out">
                    <Select value={wk.kind} onChange={(e) => setWk({ ...wk, kind: e.target.value as DismissalKind })} options={DISMISSAL_KINDS.map((k) => ({ value: k, label: k[0].toUpperCase() + k.slice(1) }))} />
                  </Field>
                  <Field label="Batter out">
                    <Select value={wk.playerOut} onChange={(e) => setWk({ ...wk, playerOut: e.target.value })} options={[inn.striker, inn.nonStriker].filter((n): n is string => Boolean(n)).map((n) => ({ value: n, label: n }))} />
                  </Field>
                  {["caught", "run out", "stumped"].includes(wk.kind) && (
                    <Field label="Fielder">
                      <Select value={wk.fielder} placeholder="—" onChange={(e) => setWk({ ...wk, fielder: e.target.value })} options={bowling.map((p) => ({ value: p.name, label: p.name }))} />
                    </Field>
                  )}
                  {wk.kind === "run out" && (
                    <Field label="Runs completed">
                      <Input type="number" min={0} max={6} value={wk.runs} onChange={(e) => setWk({ ...wk, runs: e.target.value })} className="nums" />
                    </Field>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="danger"
                    loading={busy}
                    onClick={async () => {
                      const ok = await act({ type: "ball", runs: Number(wk.runs) || 0, extra, wicket: { kind: wk.kind, playerOut: wk.playerOut, fielder: wk.fielder || undefined } });
                      if (ok) {
                        setWicketOpen(false);
                        setExtra("none");
                      }
                    }}
                  >
                    Confirm wicket
                  </Button>
                  <Button variant="ghost" onClick={() => setWicketOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-4 p-6 lg:col-span-5">
            <h2 className="border-b border-outline pb-1 font-headline text-headline-md text-royal-blue">Active Players</h2>
            <PlayerPicker label="Striker" value={inn.striker} options={batterOpts("striker")} onChange={(v) => act({ type: "set_crease", striker: v })} disabled={busy} />
            <PlayerPicker label="Non-Striker" value={inn.nonStriker} options={batterOpts("nonStriker")} onChange={(v) => act({ type: "set_crease", nonStriker: v })} disabled={busy} />
            <PlayerPicker label="Current Bowler" value={inn.currentBowler} options={bowlerOpts} onChange={(v) => act({ type: "set_crease", bowler: v })} disabled={busy} />
          </Card>
        </div>
      )}

      {/* Controls */}
      {m.innings.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" disabled={busy} icon={<Undo2 className="h-4 w-4" />} onClick={() => act({ type: "undo" })}>
            Undo
          </Button>
          {inn && !inn.completed && (
            <Button variant="secondary" disabled={busy} icon={<Square className="h-4 w-4" />} onClick={() => setConfirm("end")}>
              End innings
            </Button>
          )}
          {!finished && (
            <Button variant="secondary" disabled={busy} icon={<Flag className="h-4 w-4" />} onClick={() => setConfirm("finish")}>
              Finish match
            </Button>
          )}
          {inn && (
            <Button variant="ghost" icon={<Wrench className="h-4 w-4" />} onClick={() => setFixOpen((o) => !o)} aria-expanded={fixOpen}>
              Score correction
            </Button>
          )}
          {busy && <Spinner />}
        </div>
      )}

      {fixOpen && inn && (
        <Card className="animate-surface-enter p-6">
          <form
            className="grid grid-cols-1 items-end gap-3 md:grid-cols-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const team: Record<string, unknown> = {};
              if (fix.runs !== "") team.runs = Number(fix.runs);
              if (fix.wickets !== "") team.wickets = Number(fix.wickets);
              if (fix.overs !== "") team.overs = fix.overs;
              if (await act({ type: "manual", team })) setFix({ runs: "", wickets: "", overs: "" });
            }}
          >
            <Field label="Runs">
              <Input inputMode="numeric" placeholder={String(inn.runs)} value={fix.runs} onChange={(e) => setFix({ ...fix, runs: e.target.value.replace(/\D/g, "") })} className="nums" />
            </Field>
            <Field label="Wickets">
              <Input inputMode="numeric" placeholder={String(inn.wickets)} value={fix.wickets} onChange={(e) => setFix({ ...fix, wickets: e.target.value.replace(/\D/g, "") })} className="nums" />
            </Field>
            <Field label="Overs">
              <Input inputMode="decimal" placeholder={inn.overs} value={fix.overs} onChange={(e) => setFix({ ...fix, overs: e.target.value })} className="nums" />
            </Field>
            <Button type="submit" loading={busy}>
              Apply correction
            </Button>
            <p className="text-body-sm text-muted md:col-span-4">
              Overwrites the current innings totals. For player-level corrections use the AI assistant or the MCP update_live_score tool (action &quot;set&quot;).
            </p>
          </form>
        </Card>
      )}

      <MatchTabs key={`${m._id}-${m.innings.length}`} m={m} />

      <AlertDialog
        isOpen={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === "end" ? "End this innings now?" : "Finish the match?"}
        description={confirm === "end" ? "The innings will be closed at its current score." : "Any innings in progress is closed and the result is calculated automatically."}
        actionLabel={confirm === "end" ? "End innings" : "Finish match"}
        actionVariant="primary"
        isActionLoading={busy}
        onAction={async () => {
          await act({ type: confirm === "end" ? "end_innings" : "finish" });
          setConfirm(null);
        }}
      />
    </div>
  );
}
