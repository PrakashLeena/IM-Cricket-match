"use client";
import { useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import Link from "next/link";
import { Loader2, LogOut, Mail, Shield } from "lucide-react";
import { signInWithPopup, signOut } from "firebase/auth";
import { api } from "@/lib/client";
import { firebaseAuth, firebaseConfigured, googleProvider } from "@/lib/firebase/client";
import type { TeamJSON } from "@/lib/types";
import { Alert, OtpInput } from "@/components/forms/SquadEditor";
import { TeamEditor, type TeamPatch } from "@/components/forms/TeamEditor";
import { EmptyState } from "@/components/match/MatchCard";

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

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/manage/send-otp", { method: "POST", body: { email } });
      setStage("code");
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
      const r = await api<{ manageToken: string }>("/api/manage/verify", { method: "POST", body: { email, code } });
      storeToken(r.manageToken);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setError("");
    try {
      await signInWithPopup(firebaseAuth(), googleProvider());
      setGoogle(true);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function logout() {
    storeToken(null);
    if (session?.kind === "google") signOut(firebaseAuth());
    setGoogle(false);
    setStage("email");
    setCode("");
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-md space-y-5">
        <div>
          <h1 className="display text-3xl font-bold uppercase">Manage your team</h1>
          <p className="text-sm text-muted">Verify the captain email you registered with to edit players or delete the team.</p>
        </div>
        {error && <Alert>{error}</Alert>}
        <div className="card space-y-4 p-5">
          {stage === "email" ? (
            <form onSubmit={sendCode} className="space-y-3">
              <label className="label">Captain email</label>
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              <button className="btn-primary w-full" disabled={busy}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Email me a code
              </button>
            </form>
          ) : (
            <form onSubmit={verify} className="space-y-3">
              <p className="text-sm">
                Enter the code sent to <b>{email}</b>
              </p>
              <OtpInput value={code} onChange={setCode} disabled={busy} />
              <button className="btn-primary w-full" disabled={busy || code.length !== 6}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Verify
              </button>
              <button type="button" className="w-full text-sm font-semibold text-muted" onClick={() => setStage("email")}>
                Use a different email
              </button>
            </form>
          )}
          {firebaseConfigured && (
            <>
              <div className="flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
              </div>
              <button className="btn-ghost w-full" onClick={google}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
                  <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.6 6.7 2.6 12s4.2 9.5 9.4 9.5c5.4 0 9-3.8 9-9.2 0-.6-.1-1.1-.2-1.6H12z" />
                </svg>
                Continue with Google
              </button>
            </>
          )}
        </div>
        <p className="text-center text-sm text-muted">
          Not registered yet?{" "}
          <Link href="/register" className="font-semibold text-pitch-600 dark:text-flood">
            Register a team
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-3xl font-bold uppercase">Your teams</h1>
          <p className="text-sm text-muted">Signed in as {data?.email ?? email}</p>
        </div>
        <button className="btn-ghost" onClick={logout}>
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
      {notice && <Alert kind="success">{notice}</Alert>}
      {!teams ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted" />
      ) : !teams.length ? (
        <EmptyState icon={Shield} title="No teams linked to this email" />
      ) : (
        teams.map((t) => (
          <div key={t._id} className="card p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">{t.name}</h2>
              <span className="chip bg-surface-2 capitalize text-muted">{t.status}</span>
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
          </div>
        ))
      )}
    </div>
  );
}
