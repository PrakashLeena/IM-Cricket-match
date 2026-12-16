import Image from "next/image";
import { site } from "@/lib/site";
import { cn } from "@/lib/cn";

/** IM MATCH logo on a clean white tile (no rings, no dark backgrounds). */
export function BrandLogo({ size = 40, className, priority }: { size?: number; className?: string; priority?: boolean }) {
  return (
    <span className={cn("logo-tile inline-grid shrink-0 place-items-center p-1", className)} style={{ width: size, height: size }}>
      <Image src={site.logo} alt={`${site.shortName} logo`} width={size * 2} height={size * 2} priority={priority} className="h-full w-full object-contain" />
    </span>
  );
}

/** Official partner logos (IMSSA, MIT/IT, University of Kelaniya), each on a white tile. */
export function OfficialLogos({ size = "md" }: { size?: "sm" | "md" }) {
  const h = size === "sm" ? 28 : 56;
  return (
    <ul className={cn("flex flex-wrap items-center justify-center", size === "sm" ? "gap-1.5" : "gap-3 sm:gap-4")}>
      {site.officialLogos.map((l) => (
        <li key={l.src} title={l.title} className={cn("logo-tile grid place-items-center transition hover:-translate-y-0.5 hover:shadow-md", size === "sm" ? "rounded-[0.5rem] p-1" : "p-2.5 sm:p-3")}>
          <Image
            src={l.src}
            alt={`${l.label} logo`}
            width={l.width}
            height={l.height}
            className="w-auto object-contain"
            style={{ height: h, maxWidth: size === "sm" ? 64 : 150 }}
          />
        </li>
      ))}
    </ul>
  );
}
