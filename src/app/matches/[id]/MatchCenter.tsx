"use client";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, RefreshCw } from "lucide-react";
import { useMatch } from "@/lib/client";
import { cn } from "@/lib/cn";
import { MatchBroadcast } from "@/components/match/Scorecard";
import { Button, CardSkeleton, EmptyState, StatusPill } from "@/components/ui/stitch";

export function MatchCenter() {
  const { id } = useParams<{ id: string }>();
  const { data, error, isLoading, isValidating } = useMatch(id);

  if (isLoading) return <CardSkeleton />;
  if (error || !data)
    return (
      <EmptyState icon={Clock} title="Match not found" text={error?.message}>
        <Button href="/fixtures">Back to Team Clashes</Button>
      </EmptyState>
    );
  const m = data.match;
  const live = m.status === "live" || m.status === "innings_break";

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" size="sm" href="/fixtures" icon={<ArrowLeft className="h-4 w-4" />}>
          Team Clashes
        </Button>
        <span className="flex items-center gap-2">
          {live && <RefreshCw className={cn("h-3.5 w-3.5 text-muted", isValidating && "animate-spin")} aria-label="Auto-refreshing" />}
          <StatusPill status={m.status} />
        </span>
      </div>
      <MatchBroadcast m={m} />
    </>
  );
}
