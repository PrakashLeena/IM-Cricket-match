/**
 * Central, editable tournament configuration.
 * Anything branding-related lives here so it can be changed without touching components.
 */
export const site = {
  name: process.env.NEXT_PUBLIC_TOURNAMENT_NAME || "IM Cricket Championship",
  shortName: process.env.NEXT_PUBLIC_TOURNAMENT_SHORT_NAME || "IM Cricket",
  tagline: "Live scores, fixtures and stats — ball by ball.",
  /** Main tournament logo, also used in emails (absolute URL is built from APP_URL). */
  logo: "/logo.jpeg",
  /** Footer logo slots — drop the files into /public/logos with these names. */
  footerLogos: [
    { label: "ITMAT", src: "/logos/itmat.png" },
    { label: "University", src: "/logos/university.png" },
    { label: "Department", src: "/logos/department.png" },
  ],
  credits: "Organised by ITMAT",
  squad: { min: 6, max: 20 },
  defaultOvers: 10,
} as const;

export const PLAYER_ROLES = ["Batsman", "Bowler", "All-rounder", "Wicket-keeper"] as const;
export type PlayerRole = (typeof PLAYER_ROLES)[number];

export const MATCH_STATUSES = ["scheduled", "live", "innings_break", "completed", "abandoned"] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

export const TEAM_STATUSES = ["pending", "approved", "rejected"] as const;
export type TeamStatus = (typeof TEAM_STATUSES)[number];

export const DISMISSAL_KINDS = [
  "bowled",
  "caught",
  "lbw",
  "run out",
  "stumped",
  "hit wicket",
  "retired hurt",
] as const;
export type DismissalKind = (typeof DISMISSAL_KINDS)[number];

export function appUrl() {
  return (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
}
