import type { Metadata } from "next";
import { Leaderboard } from "./Leaderboard";

export const metadata: Metadata = { title: "Leaderboard & Stats" };

export default function Page() {
  return <Leaderboard />;
}
