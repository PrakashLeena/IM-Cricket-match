"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Shield } from "lucide-react";
import { Segmented } from "@/components/ui/stitch";
import { MatchesAdmin } from "./MatchesAdmin";
import { TeamsAdmin } from "./TeamsAdmin";

export function AdminHome() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "teams" ? "teams" : "matches";
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Admin sections"
        value={tab}
        onChange={(v) => router.replace(`/admin?tab=${v}`, { scroll: false })}
        items={[
          { value: "matches", label: "Matches & Live Scoring", icon: <CalendarDays className="h-4 w-4" /> },
          { value: "teams", label: "Teams", icon: <Shield className="h-4 w-4" /> },
        ]}
      />
      <div key={tab} className="animate-surface-enter">
        {tab === "matches" ? <MatchesAdmin /> : <TeamsAdmin />}
      </div>
    </div>
  );
}
