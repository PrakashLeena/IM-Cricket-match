"use client";
import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";
import { NAV, isActive } from "./nav";
import { BrandLogo } from "./BrandLogo";

function DesktopLinks({ path }: { path: string }) {
  return (
    <>
      {NAV.map((n) => {
        const active = isActive(path, n.href);
        const cta = n.href === "/register";
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative rounded-md px-3 py-2 text-label-lg font-semibold transition-colors duration-150",
              cta
                ? "ml-2 bg-tournament-gold text-on-gold hover:bg-bright-gold"
                : active
                  ? "text-royal-blue after:absolute after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-royal-blue"
                  : "text-muted hover:text-royal-blue"
            )}
          >
            {n.label}
          </Link>
        );
      })}
    </>
  );
}

const ActiveDesktop = () => <DesktopLinks path={usePathname()} />;

/** Desktop header. On mobile the same routes live in the always-visible bottom bar (BottomNav). */
export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-outline bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 md:h-16 md:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <BrandLogo size={36} priority />
          <span className="flex flex-col leading-none">
            <span className="font-headline text-headline-md tracking-wide text-royal-blue">{site.shortName}</span>
            <span className="hidden text-label-sm font-medium uppercase text-muted sm:block">{site.event.venue} · {site.event.dateShort}</span>
          </span>
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex">
          <Suspense fallback={<DesktopLinks path="" />}>
            <ActiveDesktop />
          </Suspense>
        </nav>
        <Link href="/register" className="rounded-md bg-tournament-gold px-3 py-1.5 text-label-lg font-semibold text-on-gold lg:hidden">
          Register
        </Link>
      </div>
    </header>
  );
}