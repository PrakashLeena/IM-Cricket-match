"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from "firebase/auth";
import { Loader2, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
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
    return <Loader2 className="mx-auto mt-16 h-7 w-7 animate-spin text-muted" />;

  if (user && state && !state.ok)
    return (
      <div className="card mx-auto mt-8 max-w-md space-y-4 p-6 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-red-500" />
        <h1 className="text-lg font-bold">Access denied</h1>
        <p className="text-sm text-muted">
          {user.email} — {state.error}
        </p>
        <button className="btn-ghost" onClick={logout}>
          <LogOut className="h-4 w-4" /> Use another account
        </button>
      </div>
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
      <div className="mx-auto mt-6 max-w-sm space-y-4">
        <div className="text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-pitch-600 dark:text-flood" />
          <h1 className="display mt-2 text-3xl font-bold uppercase">Admin</h1>
          <p className="text-sm text-muted">Authorised organisers only</p>
        </div>
        {error && <Alert>{error}</Alert>}
        <div className="card space-y-3 p-5">
          <button className="btn-ghost w-full" disabled={busy} onClick={() => run(() => signInWithPopup(firebaseAuth(), googleProvider()))}>
            Continue with Google
          </button>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => signInWithEmailAndPassword(firebaseAuth(), form.email, form.password));
            }}
          >
            <input className="input" type="email" placeholder="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="input" type="password" placeholder="Password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button className="btn-primary w-full" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
            </button>
          </form>
        </div>
      </div>
    );
  }

  return <Ctx.Provider value={{ user, assistant: state!.assistant, call, logout }}>{children}</Ctx.Provider>;
}
