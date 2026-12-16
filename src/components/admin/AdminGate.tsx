"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from "firebase/auth";
import { LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Spinner } from "@astryxdesign/core/Spinner";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { api } from "@/lib/client";
import { firebaseAuth, firebaseConfigured, googleProvider } from "@/lib/firebase/client";
import { Alert } from "@/components/forms/SquadEditor";

interface AdminCtx {
  user: User;
  assistant: boolean;
  call: <T = unknown>(url: string, init?: { method?: string; body?: unknown }) => Promise<T>;
  logout: () => void;
}

const Ctx = createContext<AdminCtx | null>(null);
/** Exposed for previews/tests that need an admin context without Firebase. */
export const AdminContextProvider = Ctx.Provider;
export const useAdmin = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAdmin outside AdminGate");
  return c;
};

export function AdminGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [state, setState] = useState<{ ok: boolean; assistant: boolean; error?: string } | null>(null);
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!firebaseConfigured) return;
    return onAuthStateChanged(firebaseAuth(), (u) => {
      setUser(u);
      setState(null);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    user
      .getIdToken()
      .then((token) => api<{ assistant: boolean }>("/api/admin/me", { token }))
      .then((r) => setState({ ok: true, assistant: r.assistant }))
      .catch((e) => setState({ ok: false, assistant: false, error: e.message }));
  }, [user]);

  const call = useCallback(
    async <T,>(url: string, init: { method?: string; body?: unknown } = {}) => {
      const token = await firebaseAuth().currentUser?.getIdToken();
      return api<T>(url, { ...init, token });
    },
    []
  );
  const logout = useCallback(() => void signOut(firebaseAuth()), []);

  if (!firebaseConfigured)
    return <Alert>Firebase is not configured. Set the NEXT_PUBLIC_FIREBASE_* variables to enable the admin panel.</Alert>;

  if (user === undefined || (user && !state))
    return (
      <span className="grid place-items-center py-24">
        <Spinner size="xl" label="Checking access…" />
      </span>
    );

  if (user && state && !state.ok)
    return (
      <Card padding={6} className="glass mx-auto mt-8 max-w-md animate-fade-up">
        <EmptyState
          icon={<ShieldAlert className="h-10 w-10 text-error" />}
          title="Access denied"
          description={`${user.email} — ${state.error}`}
          actions={<Button label="Use another account" variant="secondary" icon={<Icon icon={LogOut} />} onClick={logout} />}
        />
      </Card>
    );

  if (!user) {
    const run = async (fn: () => Promise<unknown>) => {
      setBusy(true);
      setError("");
      try {
        await fn();
      } catch (e) {
        setError((e as Error).message.replace("Firebase: ", ""));
      } finally {
        setBusy(false);
      }
    };
    return (
      <div className="mx-auto mt-4 flex max-w-sm flex-col gap-5 animate-fade-up">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandLogo size={72} />
          <Heading level={1}>Admin sign in</Heading>
          <Text color="secondary">Authorised organisers only</Text>
        </div>
        {error && <Alert>{error}</Alert>}
        <Card padding={5} className="glass">
          <div className="flex flex-col gap-4">
            <Button label="Continue with Google" variant="secondary" width="100%" isLoading={busy} onClick={() => run(() => signInWithPopup(firebaseAuth(), googleProvider()))} />
            <div className="flex items-center gap-3">
              <span className="flex-1"><Divider /></span>
              <Text type="supporting" color="secondary">or</Text>
              <span className="flex-1"><Divider /></span>
            </div>
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => signInWithEmailAndPassword(firebaseAuth(), form.email, form.password));
              }}
            >
              <TextInput label="Email" type="email" isRequired value={form.email} onChange={(v) => setForm({ ...form, email: v })} autoComplete="email" />
              <TextInput label="Password" type="password" isRequired value={form.password} onChange={(v) => setForm({ ...form, password: v })} autoComplete="current-password" />
              <Button type="submit" label="Sign in" variant="primary" width="100%" isLoading={busy} icon={<Icon icon={ShieldCheck} />} />
            </form>
          </div>
        </Card>
      </div>
    );
  }

  return <Ctx.Provider value={{ user, assistant: state!.assistant, call, logout }}>{children}</Ctx.Provider>;
}
