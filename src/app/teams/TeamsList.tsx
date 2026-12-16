"use client";
import { Shield, UserPlus } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { List, ListItem } from "@astryxdesign/core/List";
import { useTeams } from "@/lib/client";
import { EmptyState, MatchCardSkeleton } from "@/components/match/MatchCard";
import { PageHeader } from "@/components/ui/PageHeader";

export function TeamsList() {
  const { data, isLoading } = useTeams();
  const teams = data?.teams ?? [];
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={`${teams.length} registered`}
        title="Teams"
        description="Squads competing in the tournament."
        actions={<Button label="Register a team" variant="primary" href="/register" icon={<Icon icon={UserPlus} />} />}
      />
      {isLoading ? (
        <MatchCardSkeleton />
      ) : !teams.length ? (
        <EmptyState icon={Shield} title="No teams yet" text="Be the first to register!" />
      ) : (
        <div className="stagger grid items-start gap-4 md:grid-cols-2">
          {teams.map((t) => (
            <Card key={t._id} padding={0} className="glass overflow-hidden">
              <Collapsible
                defaultIsOpen={false}
                trigger={
                  <span className="flex w-full items-center gap-3 py-1">
                    <Avatar name={t.name} size="lg" shape="rounded" tooltip={false} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <Text weight="bold" maxLines={1}>{t.name}</Text>
                      <Text type="supporting" color="secondary">Capt. {t.captainName} · {t.players.length} players</Text>
                    </span>
                    {t.status === "pending" && <Badge variant="warning" label="Pending" />}
                  </span>
                }
              >
                <List density="compact" hasDividers>
                  {t.players.map((p) => (
                    <ListItem key={p._id} label={p.name} startContent={<Avatar name={p.name} size="sm" tooltip={false} />} endContent={<Text type="supporting" color="secondary">{p.role}</Text>} />
                  ))}
                </List>
              </Collapsible>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
