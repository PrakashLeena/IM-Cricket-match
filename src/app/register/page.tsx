import type { Metadata } from "next";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Team Registration" };

export default function Page() {
  return <RegisterForm />;
}
