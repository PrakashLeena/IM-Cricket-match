"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut, type User } from "firebase/auth";
import { LogOut, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { Alert, Button, Card, Field, Input } from "@/components/ui/stitch";
import { api, ApiError } from "@/lib/client";
import { firebaseAuth, firebaseConfigured, googleProvider } from "@/lib/firebase/client";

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
  const [attempt, setAttempt] = useState(0);
  const uid = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!firebaseConfigured) return;
    return onAuthStateChanged(firebaseAuth(), (u) => {
      // Only react to a real sign-in / sign-out. Re-emissions for the same account must not
      // reset the gate (that unmounted the whole panel mid-session).
      if (uid.current === (u?.uid ?? null)) return;
      uid.current = u?.uid ?? null;
      setUser(u);
      setState(null);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    user
      .getIdToken()
      .then((token) => api<{ assistant: boolean }>("/api/admin/me", { token }))
      .then((r) => !cancelled && setState({ ok: true, assistant: !!r.assistant }))
      .catch((e) => {
        if (cancelled) return;
        const denied = e instanceof ApiError && (e.status === 401 || e.status === 403);
        if (denied) setState({ ok: false, assistant: false, error: e.message });
        else if (attempt < 4) setTimeout(() => !cancelled && setAttempt((a) => a + 1), 1500 * (attempt + 1)); // transient: retry quietly
        else setState({ ok: false, assistant: false, error: "Couldn't reach the server. Check your connection and try again." });
      });
    return () => {
      cancelled = true;
    };
  }, [user, attempt]);

  const call = useCallback(async <T,>(url: string, init: { method?: string; body?: unknown } = {}) => {
    const current = firebaseAuth().currentUser;
    if (!current) throw new Error("Your session ended. Please sign in again.");
    const token = await current.getIdToken(); // refreshes automatically when expired
    return api<T>(url, { ...init, token });
  }, []);
  const logout = useCallback(() => void signOut(firebaseAuth()), []);

  if (!firebaseConfigured)
    return <Alert>Firebase is not configured. Set the NEXT_PUBLIC_FIREBASE_* variables to enable the Admin Panel.</Alert>;

  if (user === undefined || (user && !state))
    return (
      <span role="status" className="flex items-center justify-center gap-2 py-24 text-body-md text-muted">
        <Loader2 className="h-5 w-5 animate-spin text-royal-blue" /> Checking access…
      </span>
    );

  if (user && state && !state.ok)
    return (
      <Card className="mx-auto mt-6 flex w-full max-w-md animate-surface-enter flex-col items-center gap-3 p-8 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-danger-tint text-danger">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="font-headline text-headline-lg text-royal-blue">Access denied</h1>
        <p className="text-body-md text-muted">
          {user.email} — {state.error}
        </p>
        <Button variant="secondary" icon={<LogOut className="h-4 w-4" />} onClick={logout}>
          Use another account
        </Button>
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
      <div className="mx-auto flex w-full max-w-sm animate-surface-enter flex-col gap-5 pt-2">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandLogo size={72} />
          <h1 className="font-headline text-display-sm text-royal-blue">Admin Panel</h1>
          <p className="text-body-md text-muted">Authorised organisers only</p>
        </div>
        {error && <Alert>{error}</Alert>}
        <Card className="flex flex-col gap-4 p-6">
          <Button variant="secondary" block loading={busy} onClick={() => run(() => signInWithPopup(firebaseAuth(), googleProvider()))}>
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-body-sm text-muted">
            <span className="h-px flex-1 bg-outline" /> or <span className="h-px flex-1 bg-outline" />
          </div>
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => signInWithEmailAndPassword(firebaseAuth(), form.email, form.password));
            }}
          >
            <Field label="Email">
              <Input type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Password">
              <Input type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
            <Button type="submit" block loading={busy} icon={<ShieldCheck className="h-4 w-4" />}>
              Sign in
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return <Ctx.Provider value={{ user, assistant: state!.assistant, call, logout }}>{children}</Ctx.Provider>;
}
