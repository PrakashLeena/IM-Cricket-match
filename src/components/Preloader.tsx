"use client";
import { useEffect, useState } from "react";

/**
 * Preloader slot. Disabled unless NEXT_PUBLIC_ENABLE_PRELOADER=true.
 * To plug in a custom animation, replace <DefaultAnimation /> below — children always render
 * underneath, so SEO and hydration are unaffected.
 */
const ENABLED = process.env.NEXT_PUBLIC_ENABLE_PRELOADER === "true";
const MIN_MS = 900;

function DefaultAnimation() {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="h-14 w-14 animate-spin rounded-full border-4 border-pitch-500/25 border-t-flood" />
      <p className="display text-sm font-semibold uppercase tracking-[0.3em] text-muted">Loading</p>
    </div>
  );
}

export function Preloader({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(ENABLED);

  useEffect(() => {
    if (!ENABLED) return;
    const done = () => setTimeout(() => setVisible(false), MIN_MS);
    if (document.readyState === "complete") {
      const t = done();
      return () => clearTimeout(t);
    }
    window.addEventListener("load", done, { once: true });
    return () => window.removeEventListener("load", done);
  }, []);

  return (
    <>
      {children}
      {ENABLED && (
        <div
          aria-hidden={!visible}
          className={`fixed inset-0 z-[100] grid place-items-center bg-bg transition-opacity duration-500 ${visible ? "opacity-100" : "pointer-events-none opacity-0"}`}
        >
          <DefaultAnimation />
        </div>
      )}
    </>
  );
}
