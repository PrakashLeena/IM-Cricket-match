import type { Metadata } from "next";
import { TeamsList } from "./TeamsList";

export const metadata: Metadata = {
  title: "Teams & Squads",
  description: "All teams and squads taking part in IM MATCH 2026, the Industrial Management inter-batch cricket tournament.",
  alternates: { canonical: "/teams" },
};

export default function Page() {
  return <TeamsList />;
}
