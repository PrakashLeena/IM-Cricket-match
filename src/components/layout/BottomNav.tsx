"use client";
import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { NAV, isActive } from "./nav";

function Tabs({ path }: { path: string }) {
  return (
    <div className="grid grid-cols-5 gap-1 p-1.5">
      {NAV.map((n) => {
        const active = isActive(path, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-all duration-200 active:scale-95",
              active ? "bg-accent-bg text-on-accent shadow-md" : "text-secondary"
            )}
          >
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

/** App-style floating tab bar on phones and tablets. */
export function BottomNav() {
  return (
    <nav className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-40 lg:hidden" aria-label="Primary">
      <div className="glass mx-auto max-w-md rounded-3xl shadow-lg">
        <Suspense fallback={<Tabs path="" />}>
          <ActiveTabs />
        </Suspense>
      </div>
    </nav>
  );
}
