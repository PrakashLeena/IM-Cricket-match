"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Mail, ShieldCheck } from "lucide-react";
import { api } from "@/lib/client";
import { site } from "@/lib/site";
import type { TeamJSON } from "@/lib/types";
import { Alert, OtpInput, SquadEditor, emptyPlayer, type PlayerDraft } from "@/components/forms/SquadEditor";

type Step = "form" | "otp" | "done";

export function RegisterForm() {
  const [step, setStep] = useState<Step>("form");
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

  async function verify(e: React.FormEvent) {
    e.preventDefault();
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

  const field = (k: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={k}>
        {label}
      </label>
      <input id={k} className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} {...props} />
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="display text-3xl font-bold uppercase">Register your team</h1>
        <p className="text-sm text-muted">Registration is always open. We&apos;ll email a 6-digit code to verify the captain.</p>
      </div>

      <ol className="grid grid-cols-3 gap-2 text-xs font-semibold">
        {["Team details", "Verify email", "Done"].map((s, i) => {
          const idx = ["form", "otp", "done"].indexOf(step);
          return (
            <li key={s} className={`rounded-full px-3 py-2 text-center ${i <= idx ? "bg-pitch-600 text-white" : "border border-line bg-surface text-muted"}`}>
              {i + 1}. {s}
            </li>
          );
        })}
      </ol>

      {error && <Alert>{error}</Alert>}

      {step === "form" && (
        <form onSubmit={sendOtp} className="card space-y-5 p-4 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            {field("name", "Team name", { required: true, minLength: 2, maxLength: 60, placeholder: "e.g. Kelaniya Kings" })}
            {field("shortName", "Short name", { maxLength: 5, placeholder: "KK" })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("captainName", "Captain name", { required: true, minLength: 2 })}
            {field("phone", "Phone", { required: true, type: "tel", placeholder: "+94 7X XXX XXXX" })}
          </div>
          {field("email", "Captain email", { required: true, type: "email", autoComplete: "email" })}
          <SquadEditor players={players} onChange={setPlayers} />
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send verification code
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={verify} className="card space-y-4 p-4 sm:p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-pitch-600 dark:text-flood" />
            <p className="text-sm">
              We sent a 6-digit code to <b>{form.email}</b>. It expires in 10 minutes — check your spam folder too.
            </p>
          </div>
          <OtpInput value={code} onChange={setCode} disabled={busy} />
          <button className="btn-primary w-full" disabled={busy || code.length !== 6}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Verify &amp; register
          </button>
          <div className="flex justify-between text-sm">
            <button type="button" className="font-semibold text-muted hover:text-fg" onClick={() => setStep("form")}>
              ← Edit details
            </button>
            <button type="button" className="font-semibold text-pitch-600 disabled:text-muted dark:text-flood" disabled={cooldown > 0 || busy} onClick={() => sendOtp()}>
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}

      {step === "done" && team && (
        <div className="card space-y-4 p-6 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-pitch-500" />
          <h2 className="text-xl font-bold">{team.name} is registered!</h2>
          <p className="text-sm text-muted">
            A confirmation email is on its way to {team.email}. Status: <b className="capitalize">{team.status}</b>
            {team.status === "pending" && " — the organisers will approve your team shortly."}
          </p>
          <div className="flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/manage" className="btn-primary">
              Manage team
            </Link>
            <Link href="/fixtures" className="btn-ghost">
              View fixtures
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
