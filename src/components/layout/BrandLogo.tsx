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
/** `bare` drops the white tiles, for dark backgrounds such as the footer (all three PNGs are transparent). */
export function OfficialLogos({ className, bare = false }: { className?: string; bare?: boolean }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-3", bare && "w-full flex-nowrap justify-center md:w-auto md:flex-wrap md:justify-start", className)} aria-label="Official partners">
      {site.officialLogos.map((l) => (
        <li key={l.src} title={l.title} className={cn(
            "grid place-items-center transition-transform duration-150 hover:-translate-y-0.5",
            bare ? "h-9 min-w-0 px-0.5 md:h-14 md:px-1" : "h-14 logo-tile px-2.5 py-2",
          )}>
          <Image src={l.src} alt={`${l.label} logo`} width={l.width} height={l.height} className={cn("w-auto object-contain", bare ? "h-8 max-w-[84px] md:h-12 md:max-w-[140px]" : "h-10 max-w-[120px]")} />
        </li>
      ))}
    </ul>
  );
}
