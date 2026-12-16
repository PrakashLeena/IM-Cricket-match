"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Shield } from "lucide-react";
import { cn } from "@/lib/client";
import { MatchesAdmin } from "./MatchesAdmin";
import { TeamsAdmin } from "./TeamsAdmin";

export function AdminHome() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("tab") === "teams" ? "teams" : "matches";
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {[
          { id: "matches", label: "Matches & Scoring", icon: CalendarDays },
          { id: "teams", label: "Teams", icon: Shield },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => router.replace(`/admin?tab=${t.id}`, { scroll: false })}
            className={cn("flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold", tab === t.id ? "bg-pitch-600 text-white" : "border border-line bg-surface text-muted")}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>
      {tab === "matches" ? <MatchesAdmin /> : <TeamsAdmin />}
    </div>
  );
}
