import type { Metadata } from "next";
import { LiveHome } from "../LiveHome";

export const metadata: Metadata = {
  title: "Live Score & Scorecard",
  description: "Ball-by-ball live scorecard for every IM MATCH 2026 game: score, run rate, batters, bowlers and partnerships.",
  alternates: { canonical: "/scorecard" },
};

export default function Page() {
  return <LiveHome />;
}