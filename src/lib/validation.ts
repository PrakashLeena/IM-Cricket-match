import { z } from "zod";
import { DISMISSAL_KINDS, MATCH_STATUSES, PLAYER_ROLES, TEAM_STATUSES, site } from "./site";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "must be a valid id");

export const playerInput = z.object({
  _id: objectId.optional(),
  name: z.string().trim().min(2, "too short").max(60),
  role: z.enum(PLAYER_ROLES),
});

/**
 * Captain email: any valid address on any domain. Gmail (@gmail.com / @googlemail.com),
 * university (@kln.ac.lk, @stu.kln.ac.lk) and other personal providers are all accepted —
 * there is deliberately NO institutional-domain restriction. Stored lower-cased so OTP
 * lookups and "manage team" sign-in match regardless of how the captain typed it.
 */
export const captainEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "enter a valid email address (Gmail is fine)" }));

const phone = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{7,20}$/, "enter a valid phone number");

const squad = z
  .array(playerInput)
  .min(site.squad.min, `add at least ${site.squad.min} players`)
  .max(site.squad.max, `maximum ${site.squad.max} players`)
  .refine((ps) => new Set(ps.map((p) => p.name.toLowerCase())).size === ps.length, "player names must be unique");

export const teamRegistration = z.object({
  name: z.string().trim().min(2).max(60),
  shortName: z.string().trim().max(5).optional().or(z.literal("")),
  captainName: z.string().trim().min(2).max(60),
  email: captainEmail,
  phone,
  players: squad,
});
export type TeamRegistration = z.infer<typeof teamRegistration>;

export const teamUpdate = z
  .object({
    name: z.string().trim().min(2).max(60),
    shortName: z.string().trim().max(5).or(z.literal("")),
    captainName: z.string().trim().min(2).max(60),
    phone,
    players: squad,
  })
  .partial();

export const adminTeamUpdate = teamUpdate.extend({
  status: z.enum(TEAM_STATUSES).optional(),
  email: captainEmail.optional(),
});

export const emailOnly = z.object({ email: captainEmail });
export const otpVerify = z.object({ email: captainEmail, code: z.string().regex(/^\d{6}$/, "enter the 6-digit code") });

export const matchCreate = z.object({
  teamA: objectId,
  teamB: objectId,
  title: z.string().trim().max(80).optional(),
  venue: z.string().trim().max(100).optional(),
  startTime: z.coerce.date(),
  oversPerInnings: z.coerce.number().int().min(1).max(50).optional(),
  playersPerSide: z.coerce.number().int().min(2).max(11).optional(),
});

export const matchUpdate = z
  .object({
    title: z.string().trim().max(80),
    venue: z.string().trim().max(100),
    startTime: z.coerce.date(),
    oversPerInnings: z.coerce.number().int().min(1).max(50),
    playersPerSide: z.coerce.number().int().min(2).max(11),
    status: z.enum(MATCH_STATUSES),
    toss: z.object({ winner: objectId.nullable(), decision: z.enum(["bat", "bowl"]).nullable() }),
    result: z.string().trim().max(200),
    summary: z.string().trim().max(1000),
    winner: objectId.nullable(),
  })
  .partial();

const nonNeg = z.coerce.number().int().min(0);

export const ballInput = z.object({
  runs: z.coerce.number().int().min(0).max(7).default(0),
  extra: z.enum(["none", "wide", "noball", "bye", "legbye"]).default("none"),
  boundary: z.boolean().optional(),
  wicket: z
    .object({
      kind: z.enum(DISMISSAL_KINDS),
      playerOut: z.string().trim().optional(),
      fielder: z.string().trim().optional(),
    })
    .optional(),
});

export const manualUpdate = z.object({
  innings: z.coerce.number().int().min(0).max(1).optional(),
  team: z
    .object({
      runs: nonNeg.optional(),
      wickets: z.coerce.number().int().min(0).max(10).optional(),
      overs: z.union([z.number(), z.string()]).optional(),
      extras: z
        .object({ wides: nonNeg, noBalls: nonNeg, byes: nonNeg, legByes: nonNeg, penalty: nonNeg })
        .partial()
        .optional(),
    })
    .optional(),
  batters: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        runs: nonNeg.optional(),
        balls: nonNeg.optional(),
        fours: nonNeg.optional(),
        sixes: nonNeg.optional(),
        isOut: z.boolean().optional(),
        dismissal: z.string().trim().max(80).optional(),
      })
    )
    .optional(),
  bowlers: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        overs: z.union([z.number(), z.string()]).optional(),
        maidens: nonNeg.optional(),
        runs: nonNeg.optional(),
        wickets: nonNeg.optional(),
        wides: nonNeg.optional(),
        noBalls: nonNeg.optional(),
      })
    )
    .optional(),
  striker: z.string().trim().nullable().optional(),
  nonStriker: z.string().trim().nullable().optional(),
  currentBowler: z.string().trim().nullable().optional(),
  completed: z.boolean().optional(),
});

export const scoreAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start_innings"), battingTeam: objectId.optional() }),
  z.object({
    type: z.literal("set_crease"),
    striker: z.string().trim().nullable().optional(),
    nonStriker: z.string().trim().nullable().optional(),
    bowler: z.string().trim().nullable().optional(),
  }),
  ballInput.extend({ type: z.literal("ball") }),
  z.object({ type: z.literal("swap_strike") }),
  z.object({ type: z.literal("end_innings") }),
  z.object({ type: z.literal("undo") }),
  manualUpdate.extend({ type: z.literal("manual") }),
  z.object({ type: z.literal("finish"), result: z.string().trim().max(200).optional(), winner: objectId.nullable().optional() }),
]);
export type ScoreAction = z.infer<typeof scoreAction>;
