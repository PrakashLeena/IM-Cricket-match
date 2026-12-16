import type { Metadata } from "next";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Register Team" };

export default function Page() {
  return <RegisterForm />;
}
