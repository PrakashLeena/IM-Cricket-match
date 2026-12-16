"use client";
import { useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import { LogOut, Mail, Shield } from "lucide-react";
import { signInWithPopup, signOut } from "firebase/auth";
import { api } from "@/lib/client";
import { firebaseAuth, firebaseConfigured, googleProvider } from "@/lib/firebase/client";
import type { TeamJSON } from "@/lib/types";
import { OtpInput } from "@/components/forms/SquadEditor";
import { TeamEditor, type TeamPatch } from "@/components/forms/TeamEditor";
import { Alert, Button, Card, EmptyState, Field, Input, PageTitle, Pill, Spinner } from "@/components/ui/stitch";

type Session = { kind: "otp"; token: string } | { kind: "google" };

async function tokenFor(s: Session) {
  if (s.kind === "otp") return s.token;
  const u = firebaseAuth().currentUser;
  if (!u) throw new Error("Please sign in again");
  return u.getIdToken();
}

const STORAGE_KEY = "manageToken";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
function storeToken(token: string | null) {
  if (token) sessionStorage.setItem(STORAGE_KEY, token);
  else sessionStorage.removeItem(STORAGE_KEY);
  listeners.forEach((l) => l());
}

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.6 6.7 2.6 12s4.2 9.5 9.4 9.5c5.4 0 9-3.8 9-9.2 0-.6-.1-1.1-.2-1.6H12z" />
  </svg>
);

export function ManageTeam() {
  const stored = useSyncExternalStore(subscribe, () => sessionStorage.getItem(STORAGE_KEY), () => null);
  const [googleSession, setGoogle] = useState(false);
  const session: Session | null = googleSession ? { kind: "google" } : stored ? { kind: "otp", token: stored } : null;
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"email" | "code">("email");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const { data, mutate } = useSWR(session ? ["manage-teams", session.kind, stored] : null, async () => {
    try {
      return await api<{ teams: TeamJSON[]; email: string }>("/api/manage/teams", { token: await tokenFor(session!) });
    } catch (err) {
      setError((err as Error).message);
      storeToken(null);
      setGoogle(false);
      throw err;
    }
  });
  const teams = data?.teams ?? null;
  const setTeams = (fn: (t: TeamJSON[]) => TeamJSON[]) => mutate((d) => (d ? { ...d, teams: fn(d.teams) } : d), { revalidate: false });

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const sendCode = (e?: React.FormEvent) => {
    e?.preventDefault();
    return run(async () => {
      await api("/api/manage/send-otp", { method: "POST", body: { email } });
      setStage("code");
    });
  };
  const verify = (e?: React.FormEvent) => {
    e?.preventDefault();
    return run(async () => {
      const r = await api<{ manageToken: string }>("/api/manage/verify", { method: "POST", body: { email, code } });
      storeToken(r.manageToken);
    });
  };
  const google = () =>
    run(async () => {
      await signInWithPopup(firebaseAuth(), googleProvider());
      setGoogle(true);
    });

  function logout() {
    storeToken(null);
    if (session?.kind === "google") signOut(firebaseAuth());
    setGoogle(false);
    setStage("email");
    setCode("");
  }

  if (!session) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <PageTitle eyebrow={<Pill tone="blue">Captains</Pill>} title="Manage Your Team" subtitle="Verify the captain email you registered with to edit players or delete the team." />
        {error && <Alert>{error}</Alert>}
        <Card className="flex animate-surface-enter flex-col gap-4 p-6">
          {stage === "email" ? (
            <form onSubmit={sendCode} className="flex flex-col gap-4">
              <Field label="Captain email" required hint="Gmail and other email providers are supported.">
                <Input type="email" required inputMode="email" autoComplete="email" placeholder="yourname@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Button type="submit" block loading={busy} icon={<Mail className="h-4 w-4" />}>
                Email me a code
              </Button>
            </form>
          ) : (
            <form onSubmit={verify} className="flex flex-col gap-4">
              <p className="text-body-md text-muted">
                Enter the code sent to <b className="text-ink">{email}</b>
              </p>
              <OtpInput value={code} onChange={setCode} disabled={busy} />
              <Button type="submit" block loading={busy} disabled={code.length !== 6}>
                Verify
              </Button>
              <Button variant="ghost" block onClick={() => setStage("email")}>
                Use a different email
              </Button>
            </form>
          )}
          {firebaseConfigured && (
            <>
              <div className="flex items-center gap-3 text-body-sm text-muted">
                <span className="h-px flex-1 bg-outline" /> or <span className="h-px flex-1 bg-outline" />
              </div>
              <Button variant="secondary" block icon={<GoogleMark />} onClick={google}>
                Continue with Google
              </Button>
            </>
          )}
        </Card>
        <p className="text-center text-body-md text-muted">
          Not registered yet?{" "}
          <a href="/register" className="font-semibold text-royal-blue hover:text-sky-blue">
            Register a team
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageTitle
        eyebrow={<Pill tone="blue">Captain area</Pill>}
        title="Your Teams"
        subtitle={`Signed in as ${data?.email ?? email}`}
        actions={
          <Button variant="secondary" icon={<LogOut className="h-4 w-4" />} onClick={logout}>
            Sign out
          </Button>
        }
      />
      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      {!teams ? (
        <Spinner className="py-10" />
      ) : !teams.length ? (
        <EmptyState icon={Shield} title="No teams linked to this email" />
      ) : (
        teams.map((t) => (
          <Card key={t._id} className="flex animate-surface-enter flex-col gap-4 p-6">
            <div className="flex items-center justify-between gap-2 border-b border-outline pb-2">
              <h2 className="font-headline text-headline-md text-royal-blue">{t.name}</h2>
              <Pill tone={t.status === "approved" ? "live" : t.status === "pending" ? "gold" : "danger"}>{t.status}</Pill>
            </div>
            <TeamEditor
              team={t}
              onSave={async (p: TeamPatch) => {
                const { status: _s, ...patch } = p;
                void _s;
                const r = await api<{ team: TeamJSON }>(`/api/manage/teams/${t._id}`, { method: "PATCH", token: await tokenFor(session), body: patch });
                setTeams((ts) => ts.map((x) => (x._id === t._id ? r.team : x)));
              }}
              onDelete={async () => {
                await api(`/api/manage/teams/${t._id}`, { method: "DELETE", token: await tokenFor(session) });
                setTeams((ts) => ts.filter((x) => x._id !== t._id));
                setNotice(`${t.name} was deleted.`);
              }}
            />
          </Card>
        ))
      )}
    </div>
  );
}
