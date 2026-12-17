import { Suspense } from "react";
import { MatchCenter } from "./MatchCenter";
import { CardSkeleton } from "@/components/ui/stitch";

export const metadata = {
  title: "Match Centre - Live Scorecard",
  description: "Full live scorecard, ball-by-ball commentary and match summary for IM MATCH 2026.",
};

export default function Page() {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <MatchCenter />
    </Suspense>
  );
}
