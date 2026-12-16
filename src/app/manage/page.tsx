import type { Metadata } from "next";
import { ManageTeam } from "./ManageTeam";

export const metadata: Metadata = { title: "Manage Team" };

export default function Page() {
  return <ManageTeam />;
}
