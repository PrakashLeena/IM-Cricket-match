import type { Metadata } from "next";
import { Leaderboard } from "./Leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard - Standings & Top Performers",
  description: "IM MATCH 2026 team standings, net run rate, top run-scorers, wicket-takers and most sixes.",
  alternates: { canonical: "/stats" },
};

export default function Page() {
  return <Leaderboard />;
}
