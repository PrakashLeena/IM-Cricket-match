/**
 * Central, editable tournament configuration.
 * Anything branding-related lives here so it can be changed without touching components.
 */
export const site = {
  name: process.env.NEXT_PUBLIC_TOURNAMENT_NAME || "IM MATCH 2026",
  shortName: process.env.NEXT_PUBLIC_TOURNAMENT_SHORT_NAME || "IM MATCH 2026",
  tagline: "Live scores, team clashes and leaderboards — ball by ball.",
  /** Tournament day details (from the official flyer). */
  event: {
    date: "20 December 2026",
    dateShort: "20 DEC 2026",
    time: "8.00 AM onwards",
    venue: "SAIBE Ground",
    campus: "University of Kelaniya",
  },
  organiser:
    "Industrial Management Science Students' Association, Department of Industrial Management, Faculty of Science, University of Kelaniya.",
  /** IM MATCH logo on a transparent background (always shown on a white tile). */
  logo: "/logo.png",
  /**
   * Official association logos for the footer. IMSSA represents the association;
   * there is deliberately no separate "IM" badge.
   */
  officialLogos: [
    { label: "IMSSA", title: "Industrial Management Science Students' Association", src: "/logos/imssa-logo.png", width: 160, height: 161 },
    { label: "MIT | IT", title: "BSc in Management & Information Technology · BSc in Information Technology", src: "/logos/mit-it-logo.png", width: 308, height: 136 },
    { label: "University of Kelaniya", title: "University of Kelaniya", src: "/logos/uok-crest.png", width: 160, height: 161 },
  ],
  credits: "Organised by IMSSA · Department of Industrial Management, University of Kelaniya",
  /** How many teams from the standings go through to the final (shown on the leaderboard). */
  qualifiers: 2,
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
