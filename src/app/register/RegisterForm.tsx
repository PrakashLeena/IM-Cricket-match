"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Mail, RotateCw, ShieldCheck } from "lucide-react";
import { api } from "@/lib/client";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";
import type { TeamJSON } from "@/lib/types";
import { OtpInput, SquadEditor, emptyPlayer, type PlayerDraft } from "@/components/forms/SquadEditor";
import { Alert, Button, Card, Field, Input, PageTitle, Pill } from "@/components/ui/stitch";
import { TeamEditor, type TeamPatch } from "@/components/forms/TeamEditor";

type Step = 1 | 2 | 3;
const STEPS = ["Team details", "Verify email", "Done"];
const EDIT_STEPS = ["Your email", "Verify email", "Edit team"];

function StepPills({ step, labels = STEPS }: { step: Step; labels?: string[] }) {
  return (
    <ol className="mt-2 grid grid-cols-3 gap-2" aria-label="Registration progress">
      {labels.map((label, i) => {
        const n = (i + 1) as Step;
        const active = n === step;
        const done = n < step;
        return (
          <li
            key={label}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-1.5 rounded-xl p-2.5 transition-colors duration-200",
              active ? "bg-royal-blue text-white" : done ? "border border-primary-border bg-primary-tint text-royal-blue" : "border border-outline bg-card text-muted"
            )}
          >
            <span
              className={cn(
                "grid h-6 w-6 shrink-0 place-items-center rounded-full text-label-sm font-semibold",
                active ? "bg-tournament-gold text-on-gold" : done ? "bg-turf-green text-white" : "bg-subtle text-ink"
              )}
            >
              {done ? "✓" : n}
            </span>
            <span className="text-label-sm leading-tight font-semibold sm:text-label-lg">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function RegisterForm() {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState({ name: "", shortName: "", captainName: "", email: "", phone: "" });
  const [players, setPlayers] = useState<PlayerDraft[]>(() => Array.from({ length: site.squad.min }, emptyPlayer));
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [team, setTeam] = useState<TeamJSON | null>(null);
  const [token, setToken] = useState("");
  const [editMode, setEditMode] = useState(false); // email already owns a team -> OTP unlocks the editor
  const [owned, setOwned] = useState<TeamJSON[] | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const payload = () => ({
    ...form,
    email: form.email.trim().toLowerCase(),
    shortName: form.shortName.trim().toUpperCase(),
    players: players.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), role: p.role })),
  });

  async function sendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const body = editMode ? { email: form.email.trim().toLowerCase(), editOnly: true } : payload();
      const r = await api<{ resendAfterSeconds: number; existing?: boolean }>("/api/register/send-otp", { method: "POST", body });
      if (r.existing) setEditMode(true);
      setStep(2);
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
      const r = await api<{ existing: boolean; team?: TeamJSON; teams?: TeamJSON[]; manageToken: string }>("/api/register/verify", { method: "POST", body: { email: form.email.trim().toLowerCase(), code } });
      sessionStorage.setItem("manageToken", r.manageToken);
      setToken(r.manageToken);
      if (r.existing && r.teams) setOwned(r.teams);
      else setTeam(r.team ?? null);
      setStep(3);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveTeam(id: string, p: TeamPatch) {
    const { status: _s, ...patch } = p;
    void _s;
    const r = await api<{ team: TeamJSON }>(`/api/manage/teams/${id}`, { method: "PATCH", token, body: patch });
    setOwned((ts) => (ts ? ts.map((x) => (x._id === id ? r.team : x)) : ts));
  }
  async function removeTeam(id: string) {
    await api(`/api/manage/teams/${id}`, { method: "DELETE", token });
    setOwned((ts) => (ts ? ts.filter((x) => x._id !== id) : ts));
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: k === "shortName" ? e.target.value.slice(0, 5) : e.target.value });
  const section = "flex flex-col gap-4 p-6";
  const h2 = "border-b border-outline pb-1 font-headline text-headline-md text-royal-blue";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <PageTitle
          eyebrow={
            <>
              <Pill tone="live">Registration open</Pill>
              <span className="text-body-sm text-muted">
                {site.name} • {site.event.venue}
              </span>
            </>
          }
          title="Register Your Team"
          subtitle="We'll email a 6-digit code to verify the captain before your team is saved."
        />
        <StepPills step={step} labels={editMode ? EDIT_STEPS : STEPS} />
      </div>

      {error && <Alert>{error}</Alert>}

      {step === 1 && editMode && (
        <Card className="mx-auto flex w-full max-w-lg animate-surface-enter flex-col gap-4 p-6">
          <form onSubmit={sendOtp} className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-royal-blue">Edit your team</h2>
            <p className="text-body-md text-muted">Enter the captain email you registered with. We will send a code, then show your team ready to edit.</p>
            <Field label="Captain email" required>
              <Input required type="email" inputMode="email" autoComplete="email" placeholder="yourname@gmail.com" value={form.email} onChange={set("email")} />
            </Field>
            <Button type="submit" size="lg" block loading={busy} icon={<Mail className="h-4 w-4" />}>Send verification code</Button>
            <Button variant="ghost" onClick={() => { setEditMode(false); setError(""); }}>Register a new team instead</Button>
          </form>
        </Card>
      )}

      {step === 1 && !editMode && (
        <form onSubmit={sendOtp} className="flex animate-surface-enter flex-col gap-6">
          <Card className={section}>
            <h2 className={h2}>Team</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Team name" required>
                <Input required minLength={2} maxLength={60} placeholder="e.g., Batch 21 Titans" value={form.name} onChange={set("name")} />
              </Field>
              <Field label="Short name">
                <Input maxLength={5} placeholder="e.g., B21" className="uppercase placeholder:normal-case" value={form.shortName} onChange={set("shortName")} />
              </Field>
            </div>
          </Card>

          <Card className={section}>
            <h2 className={h2}>Captain</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Field label="Captain name" required>
                <Input required minLength={2} placeholder="Full name" autoComplete="name" value={form.captainName} onChange={set("captainName")} />
              </Field>
              <Field label="Phone" required>
                <Input required type="tel" inputMode="tel" placeholder="07X XXX XXXX" autoComplete="tel" className="nums" value={form.phone} onChange={set("phone")} />
              </Field>
              <Field label="Captain email" required hint="Any email works — Gmail, university or personal. The code is sent here.">
                <Input required type="email" inputMode="email" autoComplete="email" placeholder="yourname@gmail.com" value={form.email} onChange={set("email")} />
              </Field>
            </div>
          </Card>

          <Card className={section}>
            <SquadEditor players={players} onChange={setPlayers} />
          </Card>

          <div className="flex flex-col items-stretch justify-between gap-3 md:flex-row md:items-center">
            <button type="button" onClick={() => { setEditMode(true); setError(""); }} className="text-body-md font-semibold text-royal-blue hover:text-sky-blue">
              Already registered? Edit your team
            </button>
            <Button type="submit" size="lg" loading={busy} icon={<Mail className="h-4 w-4" />} className="w-full md:w-auto">
              Send verification code
            </Button>
          </div>
        </form>
      )}

      {step === 2 && (
        <Card className="mx-auto flex w-full max-w-lg animate-surface-enter flex-col gap-4 p-6">
          <form onSubmit={verify} className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-tint text-royal-blue">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-headline text-headline-md text-royal-blue">Verify your email</h2>
                <p className="text-body-md text-muted">
                  Enter the 6-digit verification code sent to <strong className="text-ink">{form.email}</strong>. It expires in 10 minutes. Check your spam or Promotions folder too.
                </p>
              </div>
            </div>
            <OtpInput value={code} onChange={setCode} disabled={busy} />
            <Button type="submit" size="lg" block loading={busy} disabled={code.length !== 6}>
              {editMode ? "Verify & edit team" : "Verify & register"}
            </Button>
            <div className="flex justify-between gap-2">
              <Button variant="ghost" size="sm" icon={<ArrowLeft className="h-4 w-4" />} onClick={() => setStep(1)}>
                Edit details
              </Button>
              <Button variant="ghost" size="sm" icon={<RotateCw className="h-4 w-4" />} disabled={cooldown > 0 || busy} onClick={() => sendOtp()}>
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {step === 3 && editMode && owned && (
        <div className="flex animate-surface-enter flex-col gap-6">
          <Alert kind="success">Email verified. Update your team below and save.</Alert>
          {owned.length === 0 && <Alert kind="info">Your team has been deleted. You can register again anytime.</Alert>}
          {owned.map((t) => (
            <Card key={t._id} className="flex flex-col gap-4 p-6">
              <h2 className="border-b border-outline pb-1 font-headline text-headline-md text-royal-blue">Edit {t.name}</h2>
              <TeamEditor team={t} onSave={(p) => saveTeam(t._id, p)} onDelete={() => removeTeam(t._id)} />
            </Card>
          ))}
        </div>
      )}

      {step === 3 && !editMode && team && (
        <Card className="flex animate-surface-enter flex-col items-center gap-3 p-8 text-center">
          <span className="grid h-16 w-16 animate-score-pop place-items-center rounded-full bg-turf-tint text-turf-green">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <h2 className="font-headline text-headline-lg text-royal-blue">{team.name} is registered!</h2>
          <p className="max-w-md text-body-md text-muted">
            A confirmation email is on its way to {team.email}. Status: <b className="capitalize text-ink">{team.status}</b>
            {team.status === "pending" && " — the organisers will approve your team shortly."}
          </p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Button href="/manage">Manage team</Button>
            <Button variant="secondary" href="/fixtures">
              View Team Clashes
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

