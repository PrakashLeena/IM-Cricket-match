import { BarChart3, CalendarDays, Radio, ShieldCheck, Trophy, UserPlus } from "lucide-react";

/** Core routes. Every item is a real, dedicated page (no hidden/stateful navigation). */
export const NAV = [
  { href: "/scorecard", label: "Live Score", short: "Live", icon: Radio },
  { href: "/fixtures", label: "Team Clashes", short: "Clashes", icon: CalendarDays },
  { href: "/stats", label: "Leaderboard", short: "Stats", icon: BarChart3 },
  { href: "/teams", label: "Teams", short: "Teams", icon: Trophy },
  { href: "/register", label: "Register", short: "Register", icon: UserPlus },
  { href: "/admin", label: "Admin", short: "Admin", icon: ShieldCheck },
] as const;

export const isActive = (path: string, href: string) =>
  href === "/scorecard" ? path === "/" || path.startsWith("/scorecard") || path.startsWith("/matches") : path.startsWith(href);