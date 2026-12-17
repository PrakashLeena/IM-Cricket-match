"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { NAV, isActive } from "./nav";

/** Mobile tab bar: every core route is one tap away, always visible (no hamburger). */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-outline bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-6">
        {NAV.map((n) => {
          const active = isActive(path, n.href);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-0.5 px-1 pb-1.5 pt-2 text-[10px] font-semibold leading-none transition-colors",
                  active ? "text-royal-blue" : "text-muted active:text-royal-blue"
                )}
              >
                <span className={cn("grid h-6 w-10 place-items-center rounded-full transition-colors", active && "bg-primary-tint")}>
                  <n.icon className="h-[18px] w-[18px]" />
                </span>
                {n.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}