"use client";
import Link from "next/link";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { Text } from "@astryxdesign/core/Text";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";
import { NAV, isActive } from "./nav";
import { ThemeToggle } from "./ThemeToggle";
import { BrandLogo, OfficialLogos } from "./BrandLogo";

function Links({ path }: { path: string }) {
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
              "relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors duration-200",
              active ? "bg-accent-bg text-on-accent shadow-sm" : "text-secondary hover:bg-overlay-hover hover:text-primary"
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

function ActiveLinks() {
  return <Links path={usePathname()} />;
}

export function Header() {
  return (
    <header className="glass sticky top-0 z-40 border-x-0 border-t-0">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-3 sm:px-5">
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label={`${site.name} home`}>
          <BrandLogo size={44} priority />
          <span className="flex min-w-0 flex-col leading-tight">
            <Text weight="bold" maxLines={1}>{site.shortName}</Text>
            <Text type="supporting" color="secondary" maxLines={1}>Live Scorecard</Text>
          </span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 lg:flex">
          <Suspense fallback={<Links path="" />}>
            <ActiveLinks />
          </Suspense>
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-2">
          <span className="hidden sm:block lg:hidden xl:block">
            <OfficialLogos size="sm" />
          </span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
