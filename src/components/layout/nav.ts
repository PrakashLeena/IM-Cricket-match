import { BarChart3, CalendarDays, Radio, ShieldCheck, UserPlus } from "lucide-react";

export const NAV = [
  { href: "/", label: "Live Scores", short: "Live", icon: Radio },
  { href: "/fixtures", label: "Fixtures", short: "Fixtures", icon: CalendarDays },
  { href: "/stats", label: "Leaderboard", short: "Stats", icon: BarChart3 },
  { href: "/register", label: "Register Team", short: "Register", icon: UserPlus },
  { href: "/admin", label: "Admin", short: "Admin", icon: ShieldCheck },
] as const;

export const isActive = (path: string, href: string) => (href === "/" ? path === "/" || path.startsWith("/matches") : path.startsWith(href));
