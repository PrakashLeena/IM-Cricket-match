"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Shield } from "lucide-react";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { MatchesAdmin } from "./MatchesAdmin";
import { TeamsAdmin } from "./TeamsAdmin";

export function AdminHome() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "teams" ? "teams" : "matches";
  return (
    <div className="flex flex-col gap-5">
      <TabList value={tab} onChange={(v) => router.replace(`/admin?tab=${v}`, { scroll: false })} hasDivider>
        <Tab value="matches" label="Matches & scoring" icon={<CalendarDays className="h-4 w-4" />} />
        <Tab value="teams" label="Teams" icon={<Shield className="h-4 w-4" />} />
      </TabList>
      <div key={tab} className="animate-fade-up">{tab === "matches" ? <MatchesAdmin /> : <TeamsAdmin />}</div>
    </div>
  );
}
