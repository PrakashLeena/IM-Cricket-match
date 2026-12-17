import type { Metadata } from "next";
import { ManageTeam } from "./ManageTeam";

export const metadata: Metadata = {
  title: "Manage Team",
  description: "Captains: verify your email to edit your IM MATCH 2026 squad.",
  robots: { index: false },
};

export default function Page() {
  return <ManageTeam />;
}
