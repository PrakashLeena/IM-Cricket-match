import Image from "next/image";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";

/** IM MATCH 2026 logo on a solid white tile (no ring, no dark background). */
export function BrandLogo({ size = 40, className, priority }: { size?: number; className?: string; priority?: boolean }) {
  return (
    <span className={cn("logo-tile inline-grid shrink-0 place-items-center p-1", className)} style={{ width: size, height: size }}>
      <Image src={site.logo} alt={`${site.name} logo`} width={size * 2} height={size * 2} priority={priority} className="h-full w-full object-contain" />
    </span>
  );
}

/** IMSSA, MIT | IT and University of Kelaniya logos, each on a white tile. */
export function OfficialLogos({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-3", className)} aria-label="Official partners">
      {site.officialLogos.map((l) => (
        <li key={l.src} title={l.title} className="logo-tile grid h-14 place-items-center px-2.5 py-2 transition-transform duration-150 hover:-translate-y-0.5">
          <Image src={l.src} alt={`${l.label} logo`} width={l.width} height={l.height} className="h-10 w-auto max-w-[120px] object-contain" />
        </li>
      ))}
    </ul>
  );
}
