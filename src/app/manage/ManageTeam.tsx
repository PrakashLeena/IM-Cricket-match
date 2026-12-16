"use client";
import { useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import { LogOut, Mail, Shield } from "lucide-react";
import { signInWithPopup, signOut } from "firebase/auth";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Badge } from "@astryxdesign/core/Badge";
import { Spinner } from "@astryxdesign/core/Spinner";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Divider } from "@astryxdesign/core/Divider";
import { api } from "@/lib/client";
import { firebaseAuth, firebaseConfigured, googleProvider } from "@/lib/firebase/client";
import type { TeamJSON } from "@/lib/types";
import { Alert, OtpInput } from "@/components/forms/SquadEditor";
import { TeamEditor, type TeamPatch } from "@/components/forms/TeamEditor";
import { EmptyState } from "@/components/match/MatchCard";
import { PageHeader } from "@/components/ui/PageHeader";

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
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <PageHeader eyebrow="Captains" title="Manage your team" description="Verify the captain email you registered with to edit players or delete the team." />
        {error && <Alert>{error}</Alert>}
        <Card padding={5} className="glass animate-fade-up">
          <div className="flex flex-col gap-4">
            {stage === "email" ? (
              <form onSubmit={sendCode} className="flex flex-col gap-4">
                <TextInput label="Captain email" type="email" isRequired value={email} onChange={setEmail} autoComplete="email" inputMode="email" startIcon={<Icon icon={Mail} />} />
                <Button type="submit" label="Email me a code" variant="primary" width="100%" isLoading={busy} />
              </form>
            ) : (
              <form onSubmit={verify} className="flex flex-col gap-4">
                <Text>
                  Enter the code sent to <b>{email}</b>
                </Text>
                <OtpInput value={code} onChange={setCode} disabled={busy} />
                <Button type="submit" label="Verify" variant="primary" width="100%" isLoading={busy} isDisabled={code.length !== 6} />
                <Button label="Use a different email" variant="ghost" width="100%" onClick={() => setStage("email")} />
              </form>
            )}
            {firebaseConfigured && (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex-1"><Divider /></span>
                  <Text type="supporting" color="secondary">or</Text>
                  <span className="flex-1"><Divider /></span>
                </div>
                <Button label="Continue with Google" variant="secondary" width="100%" icon={<GoogleMark />} onClick={google} />
              </>
            )}
          </div>
        </Card>
        <Text color="secondary" justify="center" display="block">
          Not registered yet? <a href="/register" className="font-semibold text-accent">Register a team</a>
        </Text>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <PageHeader
        eyebrow="Captain area"
        title="Your teams"
        description={`Signed in as ${data?.email ?? email}`}
        actions={<Button label="Sign out" variant="secondary" icon={<Icon icon={LogOut} />} onClick={logout} />}
      />
      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      {!teams ? (
        <span className="grid place-items-center py-10"><Spinner size="lg" /></span>
      ) : !teams.length ? (
        <EmptyState icon={Shield} title="No teams linked to this email" />
      ) : (
        teams.map((t) => (
          <Card key={t._id} padding={5} className="glass animate-fade-up">
            <div className="mb-4 flex items-center justify-between gap-2">
              <Heading level={2}>{t.name}</Heading>
              <Badge variant={t.status === "approved" ? "success" : t.status === "pending" ? "warning" : "error"} label={t.status} />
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
