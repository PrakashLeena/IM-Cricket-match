"use client";
import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";
import { cn } from "@/lib/client";
import { NAV, isActive } from "./nav";
import { ThemeToggle } from "./ThemeToggle";

function Links({ path }: { path: string }) {
  return (
    <>
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition",
            isActive(path, n.href) ? "bg-pitch-600/12 text-pitch-600 dark:text-flood" : "text-muted hover:text-fg"
          )}
        >
          <n.icon className="h-4 w-4" />
          {n.label}
        </Link>
      ))}
    </>
  );
}

function ActiveLinks() {
  return <Links path={usePathname()} />;
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 sm:px-5">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={site.logo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-flood/70" />
          <span className="display truncate text-lg font-bold uppercase leading-none tracking-wide">{site.shortName}</span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 md:flex">
          <Suspense fallback={<Links path="" />}>
            <ActiveLinks />
          </Suspense>
        </nav>
        <div className="ml-auto md:ml-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
