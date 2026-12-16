import { BarChart3, CalendarDays, Radio, ShieldCheck, UserPlus } from "lucide-react";

/** The 5 core links of the IM MATCH 2026 navbar (Stitch design). */
export const NAV = [
  { href: "/", label: "Live Score", icon: Radio },
  { href: "/fixtures", label: "Team Clashes", icon: CalendarDays },
  { href: "/stats", label: "Leaderboard", icon: BarChart3 },
  { href: "/register", label: "Team Registration", icon: UserPlus },
  { href: "/admin", label: "Admin Panel", icon: ShieldCheck },
] as const;

export const isActive = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/matches") : path.startsWith(href));
