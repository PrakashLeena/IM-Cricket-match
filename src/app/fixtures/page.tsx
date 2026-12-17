import { Suspense } from "react";
import type { Metadata } from "next";
import { Fixtures } from "./Fixtures";
import { CardSkeleton } from "@/components/ui/stitch";

export const metadata: Metadata = {
  title: "Team Clashes - Fixtures & Results",
  description: "Every IM MATCH 2026 fixture, live game and result in one place, on 20 December 2026 at SAIBE Ground, University of Kelaniya.",
  alternates: { canonical: "/fixtures" },
};

export default function Page() {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <Fixtures />
    </Suspense>
  );
}
