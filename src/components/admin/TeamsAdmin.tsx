"use client";
import { useState } from "react";
import useSWR from "swr";
import { Check, X } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { TEAM_STATUSES, type TeamStatus } from "@/lib/site";
import type { TeamJSON } from "@/lib/types";
import { TeamEditor } from "@/components/forms/TeamEditor";
import { useAdmin } from "./AdminGate";

const badge = (s: TeamStatus) => (s === "approved" ? "success" : s === "pending" ? "warning" : "error");

export function TeamsAdmin() {
  const { call } = useAdmin();
  const { data, mutate, isLoading } = useSWR(["admin-teams"], () => call<{ teams: TeamJSON[] }>("/api/admin/teams"));
  const [filter, setFilter] = useState<TeamStatus | "all">("all");
  const all = data?.teams ?? [];
  const teams = all.filter((t) => filter === "all" || t.status === filter);
  const count = (s: TeamStatus) => all.filter((t) => t.status === s).length;

  const setStatus = async (t: TeamJSON, status: TeamStatus) => {
    await call(`/api/admin/teams/${t._id}`, { method: "PATCH", body: { status } });
    mutate();
  };

  return (
    <div className="flex flex-col gap-4">
      <span className="max-w-full overflow-x-auto no-scrollbar">
        <SegmentedControl label="Filter teams" value={filter} onChange={(v) => setFilter(v as TeamStatus | "all")}>
          <SegmentedControlItem value="all" label={`All (${all.length})`} />
          {TEAM_STATUSES.map((s) => (
            <SegmentedControlItem key={s} value={s} label={`${s[0].toUpperCase() + s.slice(1)} (${count(s)})`} />
          ))}
        </SegmentedControl>
      </span>
      {isLoading && <span className="grid place-items-center py-8"><Spinner size="lg" /></span>}
      <div className="stagger flex flex-col gap-3">
        {teams.map((t) => (
          <Card key={t._id} padding={0} className="glass overflow-hidden">
            <Collapsible
              defaultIsOpen={false}
              trigger={
                <span className="flex w-full min-w-0 items-center gap-3 py-1">
                  <Avatar name={t.name} size="md" shape="rounded" tooltip={false} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <Text weight="semibold" maxLines={1}>{t.name}</Text>
                    <Text type="supporting" color="secondary" maxLines={1}>
                      {t.captainName} · {t.email} · {t.phone} · {t.players.length} players
                    </Text>
                  </span>
                  <Badge variant={badge(t.status)} label={t.status} />
                </span>
              }
            >
              <div className="flex flex-col gap-4 border-t border-border p-4">
                <div className="flex flex-wrap gap-2">
                  {t.status !== "approved" && <Button label="Approve" variant="primary" size="sm" icon={<Icon icon={Check} />} clickAction={() => setStatus(t, "approved")} />}
                  {t.status === "pending" && <Button label="Reject" variant="secondary" size="sm" icon={<Icon icon={X} />} clickAction={() => setStatus(t, "rejected")} />}
                </div>
                <TeamEditor
                  key={t._id + t.status}
                  team={t}
                  admin
                  onSave={async (p) => {
                    await call(`/api/admin/teams/${t._id}`, { method: "PATCH", body: p });
                    mutate();
                  }}
                  onDelete={async () => {
                    await call(`/api/admin/teams/${t._id}`, { method: "DELETE" });
                    mutate();
                  }}
                />
              </div>
            </Collapsible>
          </Card>
        ))}
      </div>
      {!isLoading && !teams.length && (
        <Card padding={6} className="glass">
          <EmptyState title="No teams" description="Teams appear here as captains register." isCompact />
        </Card>
      )}
    </div>
  );
}
