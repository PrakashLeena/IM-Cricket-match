import { Suspense } from "react";
import { MatchCenter } from "./MatchCenter";
import { MatchCardSkeleton } from "@/components/match/MatchCard";

export default function Page() {
  return (
    <Suspense fallback={<MatchCardSkeleton />}>
      <MatchCenter />
    </Suspense>
  );
}
