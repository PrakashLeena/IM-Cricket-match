"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, Mail, ShieldCheck, ArrowLeft, RotateCw } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Divider } from "@astryxdesign/core/Divider";
import { Stepper, Step } from "@astryxdesign/core/Stepper";
import { api } from "@/lib/client";
import { site } from "@/lib/site";
import type { TeamJSON } from "@/lib/types";
import { Alert, OtpInput, SquadEditor, emptyPlayer, type PlayerDraft } from "@/components/forms/SquadEditor";
import { PageHeader } from "@/components/ui/PageHeader";

type StepId = "form" | "otp" | "done";
const ORDER: StepId[] = ["form", "otp", "done"];

export function RegisterForm() {
  const [step, setStep] = useState<StepId>("form");
  const [form, setForm] = useState({ name: "", shortName: "", captainName: "", email: "", phone: "" });
  const [players, setPlayers] = useState<PlayerDraft[]>(() => Array.from({ length: site.squad.min }, emptyPlayer));
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [team, setTeam] = useState<TeamJSON | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const payload = () => ({ ...form, players: players.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), role: p.role })) });

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ resendAfterSeconds: number }>("/api/register/send-otp", { method: "POST", body: payload() });
      setStep("otp");
      setCode("");
      setCooldown(r.resendAfterSeconds);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api<{ team: TeamJSON; manageToken: string }>("/api/register/verify", { method: "POST", body: { email: form.email, code } });
      sessionStorage.setItem("manageToken", r.manageToken);
      setTeam(r.team);
      setStep("done");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const set = (k: keyof typeof form) => (v: string) => setForm({ ...form, [k]: k === "shortName" ? v.slice(0, 5) : v });

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <PageHeader eyebrow="Registration open" title="Register your team" description="We'll email a 6-digit code to verify the captain before your team is saved." />

      <Card padding={3} className="glass">
        <Stepper activeStep={ORDER.indexOf(step)} label="Registration progress" horizontalOptions={{ minimumStepWidth: 90, collapsedVariant: "withLabel" }}>
          <Step step={0} label="Team details" status={ORDER.indexOf(step) > 0 ? "success" : undefined} />
          <Step step={1} label="Verify email" status={ORDER.indexOf(step) > 1 ? "success" : undefined} />
          <Step step={2} label="Done" status={step === "done" ? "success" : undefined} />
        </Stepper>
      </Card>

      {error && <Alert>{error}</Alert>}

      {step === "form" && (
        <Card padding={5} className="glass animate-fade-up">
          <form onSubmit={sendOtp} className="flex flex-col gap-5">
            <Heading level={2}>Team</Heading>
            <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
              <TextInput label="Team name" isRequired placeholder="e.g. Kelaniya Kings" value={form.name} onChange={set("name")} />
              <TextInput label="Short name" placeholder="KK" value={form.shortName} onChange={set("shortName")} />
            </div>
            <Divider />
            <Heading level={2}>Captain</Heading>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Captain name" isRequired value={form.captainName} onChange={set("captainName")} autoComplete="name" />
              <TextInput label="Phone" type="tel" isRequired placeholder="+94 7X XXX XXXX" value={form.phone} onChange={set("phone")} autoComplete="tel" inputMode="tel" />
            </div>
            <TextInput label="Captain email" type="email" isRequired description="The verification code is sent here." value={form.email} onChange={set("email")} autoComplete="email" inputMode="email" />
            <Divider />
            <SquadEditor players={players} onChange={setPlayers} />
            <Button type="submit" label="Send verification code" variant="primary" size="lg" width="100%" isLoading={busy} icon={<Icon icon={Mail} />} />
          </form>
        </Card>
      )}

      {step === "otp" && (
        <Card padding={5} className="glass animate-fade-up">
          <form onSubmit={verify} className="flex flex-col gap-5">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-accent-muted text-accent">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <Text>
                We sent a 6-digit code to <b>{form.email}</b>. It expires in 10 minutes — check your spam folder too.
              </Text>
            </div>
            <OtpInput value={code} onChange={setCode} disabled={busy} />
            <Button type="submit" label="Verify & register" variant="primary" size="lg" width="100%" isLoading={busy} isDisabled={code.length !== 6} />
            <div className="flex justify-between gap-2">
              <Button label="Edit details" variant="ghost" icon={<Icon icon={ArrowLeft} />} onClick={() => setStep("form")} />
              <Button label={cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"} variant="ghost" icon={<Icon icon={RotateCw} />} isDisabled={cooldown > 0 || busy} onClick={() => sendOtp()} />
            </div>
          </form>
        </Card>
      )}

      {step === "done" && team && (
        <Card padding={6} className="glass animate-fade-up">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-success-muted text-success animate-score-pop">
              <CheckCircle2 className="h-9 w-9" />
            </span>
            <Heading level={2}>{team.name} is registered!</Heading>
            <Text color="secondary">
              A confirmation email is on its way to {team.email}. Status: <b className="capitalize">{team.status}</b>
              {team.status === "pending" && " — the organisers will approve your team shortly."}
            </Text>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <Button label="Manage team" variant="primary" href="/manage" />
              <Button label="View fixtures" variant="secondary" href="/fixtures" />
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
