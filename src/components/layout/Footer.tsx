import Link from "next/link";
import { site } from "@/lib/site";
import { OfficialLogos } from "./BrandLogo";
import { Year } from "./Year";

const LINKS = [
  { href: "/scorecard", label: "Live Score" },
  { href: "/fixtures", label: "Team Clashes" },
  { href: "/stats", label: "Leaderboard" },
  { href: "/teams", label: "Teams" },
  { href: "/register", label: "Team Registration" },
  { href: "/manage", label: "Manage Team" },
  { href: "/admin", label: "Admin Panel" },
];

/** Navy footer: tournament credit + the IMSSA, MIT | IT and University logos (no separate "IM" badge). */
export function Footer() {
  return (
    <footer className="mt-auto border-t-4 border-tournament-gold bg-navy-footer text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 md:px-6">
        <div className="flex flex-col items-center gap-4 text-center md:flex-row md:flex-wrap md:justify-between md:gap-6 md:text-left">
          <div className="max-w-md text-center md:text-left">
            <p className="text-title-md font-semibold text-tournament-gold">{site.name}</p>
            <p className="mt-1 text-body-sm leading-relaxed text-neutral-300">{site.organiser}</p>
          </div>
          <OfficialLogos bare className="gap-4 md:gap-5" />
        </div>
        <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-center md:justify-start md:gap-x-5">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-body-sm text-neutral-300 transition-colors hover:text-white">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-col items-center gap-1 border-t border-white/10 pt-3 text-center md:flex-row md:flex-wrap md:justify-between md:gap-2 md:text-left">
          <span className="text-body-sm leading-relaxed text-neutral-300">
            © <Year /> IM MATCH • {site.event.venue}, {site.event.campus}
          </span>
          <span className="text-body-sm leading-relaxed text-tournament-gold">
            {site.event.date} • {site.event.time}
          </span>
        </div>
      </div>
    </footer>
  );
}
