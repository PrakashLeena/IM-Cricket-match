import { Suspense } from "react";
import { MatchCenter } from "./MatchCenter";
import { CardSkeleton } from "@/components/ui/stitch";

export default function Page() {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <MatchCenter />
    </Suspense>
  );
}
