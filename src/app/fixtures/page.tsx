import { Suspense } from "react";
import type { Metadata } from "next";
import { Fixtures } from "./Fixtures";
import { MatchCardSkeleton } from "@/components/match/MatchCard";

export const metadata: Metadata = { title: "Fixtures & Results" };

export default function Page() {
  return (
    <Suspense fallback={<MatchCardSkeleton />}>
      <Fixtures />
    </Suspense>
  );
}
