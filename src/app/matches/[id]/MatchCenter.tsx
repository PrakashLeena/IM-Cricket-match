"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Coins, MapPin, Users, Timer, Hash } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Card } from "@astryxdesign/core/Card";
import { Spinner } from "@astryxdesign/core/Spinner";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { List, ListItem } from "@astryxdesign/core/List";
import { formatTime, useMatch } from "@/lib/client";
import { teamName } from "@/lib/cricket";
import { StatusBadge } from "@/components/match/StatusBadge";
import { LivePanel, MatchHero, Scorecard } from "@/components/match/Scorecard";
import { MatchCardSkeleton, EmptyState } from "@/components/match/MatchCard";

const TABS = ["Live", "Scorecard", "Squads", "Info"] as const;
type TabId = (typeof TABS)[number];

export function MatchCenter() {
  const { id } = useParams<{ id: string }>();
  const { data, error, isLoading, isValidating } = useMatch(id);
  const [tab, setTab] = useState<TabId | null>(null);

  if (isLoading) return <MatchCardSkeleton />;
  if (error || !data) return <EmptyState icon={Clock} title="Match not found" text={error?.message} />;
  const m = data.match;
  const isLive = m.status === "live" || m.status === "innings_break";
  const tabs = TABS.filter((t) => t !== "Live" || isLive);
  const active: TabId = tab && tabs.includes(tab) ? tab : isLive ? "Live" : m.innings.length ? "Scorecard" : "Info";

  const info = [
    { icon: Clock, label: "Start", value: formatTime(m.startTime) },
    { icon: MapPin, label: "Venue", value: m.venue },
    { icon: Coins, label: "Toss", value: m.toss.winner ? `${teamName(m, m.toss.winner)} won the toss and chose to ${m.toss.decision} first` : "Toss yet to happen" },
    { icon: Timer, label: "Format", value: `${m.oversPerInnings} overs per side` },
    { icon: Hash, label: "Players", value: `${m.playersPerSide} per side` },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <Button label="Fixtures" variant="ghost" size="sm" href="/fixtures" icon={<Icon icon={ArrowLeft} />} />
        <span className="flex items-center gap-2">
          {isLive && isValidating && <Spinner size="sm" aria-label="Refreshing" />}
          <StatusBadge status={m.status} />
        </span>
      </div>
      <div className="flex flex-col gap-1 animate-fade-up">
        <Heading level={1}>{m.teamAInfo?.name} vs {m.teamBInfo?.name}</Heading>
        <Text color="secondary">{m.title} · {m.oversPerInnings} overs · {m.venue}</Text>
      </div>

      <MatchHero m={m} />

      <div className="glass sticky top-16 z-30 -mx-3 border-x-0 px-3 sm:-mx-5 sm:px-5">
        <TabList value={active} onChange={(v) => setTab(v as TabId)} layout="fill">
          {tabs.map((t) => (
            <Tab key={t} value={t} label={t} endContent={t === "Live" ? <span className="ml-1 h-2 w-2 animate-pulse rounded-full bg-ball" /> : undefined} />
          ))}
        </TabList>
      </div>

      <div key={active} className="animate-fade-up">
        {active === "Live" && (
          <div className="flex flex-col gap-4">
            <LivePanel m={m} />
            {m.status === "innings_break" && <EmptyState icon={Clock} title="Innings break" text={m.summary} />}
            {m.summary && m.status === "live" && <Text color="secondary" justify="center" display="block">{m.summary}</Text>}
          </div>
        )}

        {active === "Scorecard" && (m.innings.length ? <Scorecard m={m} /> : <EmptyState icon={Clock} title="The scorecard appears once the match starts" />)}

        {active === "Squads" && (
          <div className="stagger grid gap-4 md:grid-cols-2">
            {[m.teamAInfo, m.teamBInfo].map((t) => (
              <Card key={t?._id} padding={0} className="glass overflow-hidden">
                <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                  <Users className="h-4 w-4 text-secondary" />
                  <Text weight="bold">{t?.name}</Text>
                  <span className="ml-auto"><Text type="supporting" color="secondary">{t?.players.length} players</Text></span>
                </div>
                <List density="compact" hasDividers>
                  {t?.players.map((p) => (
                    <ListItem key={p._id} label={p.name} endContent={<Text type="supporting" color="secondary">{p.role}</Text>} />
                  ))}
                </List>
              </Card>
            ))}
          </div>
        )}

        {active === "Info" && (
          <Card padding={0} className="glass overflow-hidden">
            <List hasDividers>
              {info.map((i) => (
                <ListItem key={i.label} label={i.value} description={i.label} startContent={<span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-muted text-accent"><i.icon className="h-4 w-4" /></span>} />
              ))}
            </List>
          </Card>
        )}
      </div>
    </div>
  );
}
