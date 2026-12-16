"use client";
import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/client";
import { NAV, isActive } from "./nav";

function Tabs({ path }: { path: string }) {
  return (
    <div className="grid grid-cols-5">
      {NAV.map((n) => {
        const active = isActive(path, n.href);
        return (
          <Link key={n.href} href={n.href} className={cn("relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold", active ? "text-pitch-600 dark:text-flood" : "text-muted")}>
            {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-pitch-600 dark:bg-flood" />}
            <n.icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
            {n.short}
          </Link>
        );
      })}
    </div>
  );
}

function ActiveTabs() {
  return <Tabs path={usePathname()} />;
}

/** App-style bottom tab bar on phones. */
export function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <Suspense fallback={<Tabs path="" />}>
        <ActiveTabs />
      </Suspense>
    </nav>
  );
}
