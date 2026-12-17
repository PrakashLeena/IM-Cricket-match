import type { Metadata } from "next";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = {
  title: "Team Registration",
  description: "Register your team for IM MATCH 2026 with email OTP verification, or verify the same email again to edit your existing team.",
  alternates: { canonical: "/register" },
};

export default function Page() {
  return <RegisterForm />;
}
