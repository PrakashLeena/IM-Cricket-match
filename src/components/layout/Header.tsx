"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";
import { NAV, isActive } from "./nav";
import { BrandLogo } from "./BrandLogo";

function DesktopLinks({ path }: { path: string }) {
  return (
    <>
      {NAV.map((n) => {
        const active = isActive(path, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg border-b-2 px-3 py-2 text-label-lg font-semibold transition-colors duration-[120ms] ease-out",
              active ? "border-tournament-gold bg-navy-footer text-tournament-gold" : "border-transparent text-white hover:bg-navy-footer"
            )}
          >
            {n.label}
          </Link>
        );
      })}
    </>
  );
}

function MobileLinks({ path, onNavigate }: { path: string; onNavigate: () => void }) {
  return (
    <>
      {NAV.map((n) => {
        const active = isActive(path, n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2.5 text-label-lg font-semibold",
              active ? "bg-navy-footer text-tournament-gold" : "text-white hover:bg-navy-footer"
            )}
          >
            <n.icon className="h-4 w-4" />
            {n.label}
          </Link>
        );
      })}
    </>
  );
}

const ActiveDesktop = () => <DesktopLinks path={usePathname()} />;
const ActiveMobile = ({ onNavigate }: { onNavigate: () => void }) => <MobileLinks path={usePathname()} onNavigate={onNavigate} />;

/** Shared app header: IM MATCH 2026 logo + title and the 5 core links. */
export function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-royal-blue to-sky-blue text-white shadow-sm">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" onClick={() => setOpen(false)}>
            <BrandLogo size={42} priority />
            <span className="font-headline text-headline-md tracking-wide">{site.shortName}</span>
          </Link>
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            <Suspense fallback={<DesktopLinks path="" />}>
              <ActiveDesktop />
            </Suspense>
          </nav>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-navy-footer lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav id="mobile-nav" aria-label="Mobile navigation" className="flex animate-surface-enter flex-col gap-1 border-t border-sky-blue pb-4 pt-2 lg:hidden">
            <Suspense fallback={<MobileLinks path="" onNavigate={() => setOpen(false)} />}>
              <ActiveMobile onNavigate={() => setOpen(false)} />
            </Suspense>
          </nav>
        )}
      </div>
    </header>
  );
}
