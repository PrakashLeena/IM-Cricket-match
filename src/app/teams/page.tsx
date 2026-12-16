import type { Metadata } from "next";
import { TeamsList } from "./TeamsList";

export const metadata: Metadata = { title: "Teams" };

export default function Page() {
  return <TeamsList />;
}
