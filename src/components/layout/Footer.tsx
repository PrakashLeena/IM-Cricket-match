import Link from "next/link";
import { site } from "@/lib/site";
import { LogoSlot, Year } from "./LogoSlot";

export function Footer() {
  return (
    <footer className="pb-safe mt-12 border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-5">
        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
          {site.footerLogos.map((l) => (
            <LogoSlot key={l.label} {...l} />
          ))}
        </div>
        <div className="mt-8 flex flex-col items-center gap-4 text-sm text-muted sm:flex-row sm:justify-between">
          <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <Link href="/fixtures" className="hover:text-fg">Fixtures</Link>
            <Link href="/stats" className="hover:text-fg">Leaderboard</Link>
            <Link href="/teams" className="hover:text-fg">Teams</Link>
            <Link href="/register" className="hover:text-fg">Register</Link>
            <Link href="/manage" className="hover:text-fg">Manage Team</Link>
          </nav>
          <p className="text-center">
            © <Year /> {site.name} · {site.credits}
          </p>
        </div>
      </div>
    </footer>
  );
}
