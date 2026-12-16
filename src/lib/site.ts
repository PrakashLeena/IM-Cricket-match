/**
 * Central, editable tournament configuration.
 * Anything branding-related lives here so it can be changed without touching components.
 */
export const site = {
  name: process.env.NEXT_PUBLIC_TOURNAMENT_NAME || "IM Cricket Championship",
  shortName: process.env.NEXT_PUBLIC_TOURNAMENT_SHORT_NAME || "IM Cricket",
  tagline: "Live scores, fixtures and stats — ball by ball.",
  /** IM MATCH logo on a transparent background (always shown on a white tile). */
  logo: "/logo.png",
  /** Official partner logos (files in /public/logos), shown on white tiles in the footer and header. */
  officialLogos: [
    { label: "IMSSA", title: "Industrial Management Science Students' Association", src: "/logos/imssa-logo.png", width: 160, height: 161 },
    { label: "MIT / IT", title: "BSc in Management & Information Technology · BSc in Information Technology", src: "/logos/mit-it-logo.png", width: 308, height: 136 },
    { label: "University of Kelaniya", title: "University of Kelaniya", src: "/logos/uok-crest.png", width: 160, height: 161 },
  ],
  credits: "Organised by IMSSA · Department of Industrial Management, University of Kelaniya",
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
