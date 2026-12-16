import Link from "next/link";
import { Text } from "@astryxdesign/core/Text";
import { Divider } from "@astryxdesign/core/Divider";
import { site } from "@/lib/site";
import { BrandLogo, OfficialLogos } from "./BrandLogo";
import { Year } from "./Year";

const LINKS = [
  { href: "/fixtures", label: "Fixtures" },
  { href: "/stats", label: "Leaderboard" },
  { href: "/teams", label: "Teams" },
  { href: "/register", label: "Register" },
  { href: "/manage", label: "Manage Team" },
];

export function Footer() {
  return (
    <footer className="pb-safe mt-16">
      <div className="glass border-x-0 border-b-0">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-4 py-10 sm:px-5">
          <Text type="label" color="secondary">In association with</Text>
          <OfficialLogos />
          <Divider />
          <div className="flex w-full flex-col items-center gap-5 md:flex-row md:justify-between">
            <Link href="/" className="flex items-center gap-3">
              <BrandLogo size={48} />
              <span className="flex flex-col">
                <Text weight="bold">{site.name}</Text>
                <Text type="supporting" color="secondary">{site.tagline}</Text>
              </span>
            </Link>
            <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2" aria-label="Footer">
              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="text-sm font-medium text-secondary transition-colors hover:text-accent">
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
          <Text type="supporting" color="secondary" justify="center">
            © <Year /> {site.name} · {site.credits}
          </Text>
        </div>
      </div>
    </footer>
  );
}
