import { Suspense } from "react";
import { ScoringConsole } from "@/components/admin/ScoringConsole";

export default function Page() {
  return (
    <Suspense>
      <ScoringConsole />
    </Suspense>
  );
}
