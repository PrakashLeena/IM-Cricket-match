"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowLeftRight, ExternalLink, Flag, Play, Square, Undo2, Wrench } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Selector } from "@astryxdesign/core/Selector";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { TextInput } from "@astryxdesign/core/TextInput";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Banner } from "@astryxdesign/core/Banner";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { useMatch } from "@/lib/client";
import { cn } from "@/lib/cn";
import { teamName } from "@/lib/cricket";
import { DISMISSAL_KINDS, type DismissalKind } from "@/lib/site";
import type { Innings, MatchJSON } from "@/lib/types";
import { Alert } from "@/components/forms/SquadEditor";
import { LivePanel, MatchHero, Scorecard } from "@/components/match/Scorecard";
import { useAdmin } from "./AdminGate";

type Extra = "none" | "wide" | "noball" | "bye" | "legbye";
const EXTRA_HELP: Record<Extra, string> = {
  none: "",
  wide: "Wide: 1 run is added automatically. Tap the extra runs taken (usually 0).",
  noball: "No-ball: 1 run is added automatically. Tap the runs scored off the bat.",
  bye: "Tap the number of byes run.",
  legbye: "Tap the number of leg byes run.",
};
const CUSTOM = "__custom";

function squadOf(m: MatchJSON, teamId: string) {
  return (String(m.teamAInfo?._id) === teamId ? m.teamAInfo : m.teamBInfo)?.players ?? [];
}

type Opt = { value: string; label: string; description?: string; disabled?: boolean };

/** Player picker: squad list plus a free-text "other player" escape hatch. */
function PlayerPicker({ label, value, options, onChange, isDisabled }: { label: string; value: string | null; options: Opt[]; onChange: (v: string) => void; isDisabled?: boolean }) {
  const [custom, setCustom] = useState<string | null>(null);
  if (custom !== null)
    return (
      <TextInput
        label={label}
        placeholder="Type a name, press Enter"
        hasAutoFocus
        value={custom}
        onChange={setCustom}
        onEnter={() => {
          if (custom.trim()) onChange(custom.trim());
          setCustom(null);
        }}
        description="Press Enter to confirm"
      />
    );
  return (
    <Selector
      label={label}
      hasSearch
      value={value ?? undefined}
      isDisabled={isDisabled}
      placeholder="Select…"
      presentation="adaptive"
      status={value ? undefined : { type: "warning" }}
      onChange={(v) => (v === CUSTOM ? setCustom("") : v && onChange(v))}
      options={[...options, { type: "divider" as const }, { value: CUSTOM, label: "+ Other player…" }]}
    />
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
  const [toss, setToss] = useState<{ winner: string; decision: "bat" | "bowl" }>({ winner: "", decision: "bat" });
  const [fix, setFix] = useState({ runs: "", wickets: "", overs: "" });
  const [confirm, setConfirm] = useState<null | "end" | "finish">(null);

  if (isLoading || !data)
    return (
      <span className="grid place-items-center py-16">
        <Spinner size="xl" />
      </span>
    );
  const m = data.match;
  const inn: Innings | undefined = m.innings[m.currentInnings];
  const finished = m.status === "completed" || m.status === "abandoned";

  async function act(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const r = await call<{ match: MatchJSON }>(`/api/admin/matches/${id}/score`, { method: "POST", body });
      mutate({ match: r.match }, { revalidate: false });
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(12);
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
      const r = await call<{ match: MatchJSON }>(`/api/admin/matches/${id}`, { method: "PATCH", body: { toss } });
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
  const batterOpts = (slot: "striker" | "nonStriker"): Opt[] => {
    const other = slot === "striker" ? inn?.nonStriker : inn?.striker;
    const names = new Set([...batting.map((p) => p.name), ...(inn?.batting.map((b) => b.name) ?? [])]);
    return [...names].map((name) => {
      const b = inn?.batting.find((x) => x.name === name);
      return { value: name, label: name, description: b ? (b.isOut ? `Out · ${b.runs}(${b.balls})` : `${b.runs} (${b.balls})`) : undefined, disabled: b?.isOut || name === other };
    });
  };
  const bowlerOpts: Opt[] = [...new Set([...bowling.map((p) => p.name), ...(inn?.bowling.map((b) => b.name) ?? [])])].map((name) => {
    const b = inn?.bowling.find((x) => x.name === name);
    const blocked = name === inn?.lastOverBowler && (inn?.balls ?? 0) % 6 === 0;
    return { value: name, label: name, description: blocked ? "Bowled the last over" : b ? `${b.overs}-${b.maidens}-${b.runs}-${b.wickets}` : undefined, disabled: blocked };
  });
  const ready = Boolean(inn && !inn.completed && inn.striker && inn.nonStriker && inn.currentBowler);
  const tossWinner = toss.winner || m.toss.winner || "";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <Button label="All matches" variant="ghost" size="sm" href="/admin" icon={<Icon icon={ArrowLeft} />} />
        <Button label="Public view" variant="ghost" size="sm" href={`/matches/${id}`} target="_blank" endContent={<Icon icon={ExternalLink} size="sm" />} />
      </div>
      <MatchHero m={m} />
      {error && <Alert>{error}</Alert>}

      {/* ---------- Pre-match ---------- */}
      {!inn && !finished && (
        <Card padding={5} className="glass animate-fade-up">
          <div className="flex flex-col gap-4">
            <Heading level={2}>Toss &amp; start</Heading>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Selector
                label="Toss winner"
                value={tossWinner || undefined}
                onChange={(v) => v && setToss({ ...toss, winner: v })}
                options={[
                  { value: m.teamA, label: m.teamAInfo?.name ?? "Team A" },
                  { value: m.teamB, label: m.teamBInfo?.name ?? "Team B" },
                ]}
              />
              <SegmentedControl label="Toss decision" value={toss.decision} onChange={(v) => setToss({ ...toss, decision: v as "bat" | "bowl" })} layout="fill">
                <SegmentedControlItem value="bat" label="Bat first" />
                <SegmentedControlItem value="bowl" label="Bowl first" />
              </SegmentedControl>
              <Button label="Save toss" variant="secondary" isDisabled={busy || !toss.winner} onClick={saveToss} />
            </div>
            <Text color="secondary">{m.toss.winner ? m.summary : "Without a toss, Team A bats first."}</Text>
            <Button label="Start 1st innings" variant="primary" size="lg" width="100%" isLoading={busy} icon={<Icon icon={Play} />} onClick={() => act({ type: "start_innings" })} />
          </div>
        </Card>
      )}
      {inn?.completed && m.currentInnings === 0 && !finished && (
        <Banner
          status="info"
          title={`Innings break — ${teamName(m, inn.bowlingTeam)} need ${inn.runs + 1} to win`}
          collapsible={false}
          endContent={<Button label="Start 2nd innings" variant="primary" isLoading={busy} icon={<Icon icon={Play} />} onClick={() => act({ type: "start_innings" })} />}
        />
      )}

      {/* ---------- Live scoring ---------- */}
      {inn && !inn.completed && !finished && (
        <>
          <Card padding={4} className="glass">
            <div className="grid gap-3 sm:grid-cols-3">
              <PlayerPicker label="Striker *" value={inn.striker} options={batterOpts("striker")} onChange={(v) => act({ type: "set_crease", striker: v })} isDisabled={busy} />
              <PlayerPicker label="Non-striker" value={inn.nonStriker} options={batterOpts("nonStriker")} onChange={(v) => act({ type: "set_crease", nonStriker: v })} isDisabled={busy} />
              <PlayerPicker label="Bowler" value={inn.currentBowler} options={bowlerOpts} onChange={(v) => act({ type: "set_crease", bowler: v })} isDisabled={busy} />
            </div>
          </Card>

          <Card padding={4} className={cn("glass transition-opacity", !ready && "opacity-70")}>
            <div className="flex flex-col gap-4">
              <span className="max-w-full overflow-x-auto no-scrollbar">
                <SegmentedControl label="Delivery type" value={extra} onChange={(v) => setExtra(v as Extra)}>
                  <SegmentedControlItem value="none" label="Normal" />
                  <SegmentedControlItem value="wide" label="Wide" />
                  <SegmentedControlItem value="noball" label="No ball" />
                  <SegmentedControlItem value="bye" label="Bye" />
                  <SegmentedControlItem value="legbye" label="Leg bye" />
                </SegmentedControl>
              </span>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                {[0, 1, 2, 3, 4, 6, 5].map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={!ready || busy}
                    onClick={() => ball(r)}
                    aria-label={`${r} run${r === 1 ? "" : "s"}${extra !== "none" ? ` (${extra})` : ""}`}
                    className={cn(
                      "display h-16 rounded-2xl text-3xl transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md active:scale-95 disabled:pointer-events-none disabled:opacity-40",
                      r === 4 ? "bg-accent-bg text-on-accent" : r === 6 ? "bg-purple-600 text-white" : "border border-border bg-surface text-primary"
                    )}
                  >
                    {r === 0 && extra === "none" ? "•" : r}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={!ready || busy}
                  onClick={() => {
                    setWk({ kind: extra === "none" ? "bowled" : "run out", playerOut: inn.striker ?? "", fielder: "", runs: 0 });
                    setWicketOpen(true);
                  }}
                  className="display h-16 rounded-2xl bg-ball text-3xl text-white shadow-[0_6px_20px_-6px_rgb(225_29_72/0.7)] transition-all duration-150 hover:-translate-y-0.5 active:scale-95 disabled:pointer-events-none disabled:opacity-40"
                >
                  W
                </button>
              </div>
              {extra !== "none" && <Text type="supporting" color="secondary">{EXTRA_HELP[extra]}</Text>}
              {!ready && <Text type="supporting" color="secondary">Select the striker, non-striker and bowler to start scoring.</Text>}

              {wicketOpen && (
                <Card padding={4} variant="red" className="animate-fade-up">
                  <div className="flex flex-col gap-3">
                    <Heading level={3}>Wicket</Heading>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Selector label="How out" value={wk.kind} onChange={(v) => v && setWk({ ...wk, kind: v as DismissalKind })} options={DISMISSAL_KINDS.map((k) => ({ value: k, label: k[0].toUpperCase() + k.slice(1) }))} />
                      <Selector
                        label="Batter out"
                        value={wk.playerOut || undefined}
                        onChange={(v) => v && setWk({ ...wk, playerOut: v })}
                        options={[inn.striker, inn.nonStriker].filter((n): n is string => Boolean(n)).map((n) => ({ value: n, label: n }))}
                      />
                      {["caught", "run out", "stumped"].includes(wk.kind) && (
                        <Selector label="Fielder" isOptional hasClear hasSearch value={wk.fielder || null} onChange={(v) => setWk({ ...wk, fielder: v ?? "" })} options={bowling.map((p) => ({ value: p.name, label: p.name }))} />
                      )}
                      {wk.kind === "run out" && <NumberInput label="Runs completed" value={wk.runs} onChange={(v) => setWk({ ...wk, runs: v })} min={0} max={6} isIntegerOnly hasNumberSteppers />}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        label="Confirm wicket"
                        variant="destructive"
                        isLoading={busy}
                        onClick={async () => {
                          const ok = await act({ type: "ball", runs: wk.runs, extra, wicket: { kind: wk.kind, playerOut: wk.playerOut, fielder: wk.fielder || undefined } });
                          if (ok) {
                            setWicketOpen(false);
                            setExtra("none");
                          }
                        }}
                      />
                      <Button label="Cancel" variant="ghost" onClick={() => setWicketOpen(false)} />
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </Card>
        </>
      )}

      {/* ---------- Controls ---------- */}
      {m.innings.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Button label="Undo" variant="secondary" isDisabled={busy} icon={<Icon icon={Undo2} />} onClick={() => act({ type: "undo" })} />
          {inn && !inn.completed && (
            <>
              <Button label="Swap strike" variant="secondary" isDisabled={busy} icon={<Icon icon={ArrowLeftRight} />} onClick={() => act({ type: "swap_strike" })} />
              <Button label="End innings" variant="secondary" isDisabled={busy} icon={<Icon icon={Square} />} onClick={() => setConfirm("end")} />
            </>
          )}
          {!finished && <Button label="Finish match" variant="secondary" isDisabled={busy} icon={<Icon icon={Flag} />} onClick={() => setConfirm("finish")} />}
          {busy && <Spinner size="md" />}
        </div>
      )}

      {inn && (
        <Card padding={0} className="glass overflow-hidden">
          <Collapsible
            defaultIsOpen={false}
            trigger={
              <span className="flex items-center gap-2 py-1">
                <Wrench className="h-4 w-4 text-secondary" />
                <Text weight="semibold">Score correction</Text>
              </span>
            }
          >
            <form
              className="grid gap-3 border-t border-border p-4 sm:grid-cols-4 sm:items-end"
              onSubmit={async (e) => {
                e.preventDefault();
                const team: Record<string, unknown> = {};
                if (fix.runs !== "") team.runs = Number(fix.runs);
                if (fix.wickets !== "") team.wickets = Number(fix.wickets);
                if (fix.overs !== "") team.overs = fix.overs;
                if (await act({ type: "manual", team })) setFix({ runs: "", wickets: "", overs: "" });
              }}
            >
              <TextInput label="Runs" placeholder={String(inn.runs)} inputMode="numeric" value={fix.runs} onChange={(v) => setFix({ ...fix, runs: v.replace(/\D/g, "") })} />
              <TextInput label="Wickets" placeholder={String(inn.wickets)} inputMode="numeric" value={fix.wickets} onChange={(v) => setFix({ ...fix, wickets: v.replace(/\D/g, "") })} />
              <TextInput label="Overs" placeholder={inn.overs} inputMode="decimal" value={fix.overs} onChange={(v) => setFix({ ...fix, overs: v })} />
              <Button type="submit" label="Apply correction" variant="primary" isLoading={busy} />
              <span className="sm:col-span-4">
                <Text type="supporting" color="secondary">
                  Overwrites the current innings totals. For player-level corrections use the AI assistant or the MCP update_live_score tool (action &quot;set&quot;).
                </Text>
              </span>
            </form>
          </Collapsible>
        </Card>
      )}

      <LivePanel m={m} />
      <Scorecard m={m} />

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
