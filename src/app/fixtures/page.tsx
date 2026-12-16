import { Suspense } from "react";
import type { Metadata } from "next";
import { Fixtures } from "./Fixtures";
import { CardSkeleton } from "@/components/ui/stitch";

export const metadata: Metadata = { title: "Team Clashes" };

export default function Page() {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <Fixtures />
    </Suspense>
  );
}
