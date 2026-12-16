"use client";
import Link from "next/link";
import { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { themes, defaultThemeSlug } from "@/astryx-themes";

type Mode = "light" | "dark";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
// localStorage is the source of truth: the root <Theme> itself writes data-theme onto <html>.
const readMode = (): Mode => {
  try {
    return localStorage.getItem("theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
};

const ModeCtx = createContext<{ mode: Mode; toggle: () => void }>({ mode: "dark", toggle: () => {} });
export const useColorMode = () => useContext(ModeCtx);

export function Providers({ children }: { children: React.ReactNode }) {
  // layout.tsx's inline script applies the saved mode before paint; this keeps <Theme> in sync.
  const mode = useSyncExternalStore(subscribe, readMode, () => "dark" as Mode);
  const toggle = useCallback(() => {
    const next: Mode = readMode() === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("theme", next);
    } catch {}
    document.documentElement.dataset.theme = next;
    listeners.forEach((l) => l());
  }, []);

  return (
    <ModeCtx.Provider value={{ mode, toggle }}>
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        <LinkProvider component={Link}>{children}</LinkProvider>
      </Theme>
    </ModeCtx.Provider>
  );
}
