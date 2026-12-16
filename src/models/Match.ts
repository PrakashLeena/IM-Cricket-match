import mongoose, { Schema, type Model } from "mongoose";
import { MATCH_STATUSES } from "@/lib/site";
import type { Innings, MatchJSON } from "@/lib/types";

const n = { type: Number, default: 0 };

const BatterSchema = new Schema(
  {
    playerId: String,
    name: { type: String, required: true },
    runs: n,
    balls: n,
    fours: n,
    sixes: n,
    isOut: { type: Boolean, default: false },
    dismissal: { type: String, default: "not out" },
    strikeRate: n,
  },
  { _id: false }
);

const BowlerSchema = new Schema(
  {
    playerId: String,
    name: { type: String, required: true },
    balls: n,
    maidens: n,
    runs: n,
    wickets: n,
    wides: n,
    noBalls: n,
    overs: { type: String, default: "0" },
    economy: n,
  },
  { _id: false }
);

const InningsSchema = new Schema(
  {
    battingTeam: { type: String, required: true },
    bowlingTeam: { type: String, required: true },
    runs: n,
    wickets: n,
    balls: n,
    overs: { type: String, default: "0" },
    extras: {
      wides: n,
      noBalls: n,
      byes: n,
      legByes: n,
      penalty: n,
    },
    fours: n,
    sixes: n,
    runRate: n,
    batting: { type: [BatterSchema], default: [] },
    bowling: { type: [BowlerSchema], default: [] },
    striker: { type: String, default: null },
    nonStriker: { type: String, default: null },
    currentBowler: { type: String, default: null },
    lastOverBowler: { type: String, default: null },
    thisOver: { type: [String], default: [] },
    overRuns: n,
    recentBalls: { type: [String], default: [] },
    fallOfWickets: {
      type: [{ wicket: Number, score: Number, batter: String, over: String, _id: false }],
      default: [],
    },
    maxWickets: { type: Number, default: 10 },
    target: { type: Number, default: null },
    completed: { type: Boolean, default: false },
  },
  { _id: false }
);

export interface MatchDoc extends Omit<MatchJSON, "_id" | "teamA" | "teamB" | "startTime" | "innings" | "winner" | "teamAInfo" | "teamBInfo"> {
  _id: mongoose.Types.ObjectId;
  teamA: mongoose.Types.ObjectId;
  teamB: mongoose.Types.ObjectId;
  winner: mongoose.Types.ObjectId | null;
  startTime: Date;
  innings: Innings[];
  undoStack: unknown[];
}

const MatchSchema = new Schema<MatchDoc>(
  {
    title: { type: String, default: "", trim: true, maxlength: 80 },
    teamA: { type: Schema.Types.ObjectId, ref: "Team", required: true },
    teamB: { type: Schema.Types.ObjectId, ref: "Team", required: true },
    venue: { type: String, default: "Main Ground", trim: true, maxlength: 100 },
    startTime: { type: Date, required: true, index: true },
    oversPerInnings: { type: Number, default: 10, min: 1, max: 50 },
    playersPerSide: { type: Number, default: 11, min: 2, max: 11 },
    status: { type: String, enum: MATCH_STATUSES, default: "scheduled", index: true },
    toss: {
      winner: { type: String, default: null },
      decision: { type: String, enum: ["bat", "bowl", null], default: null },
    },
    innings: { type: [InningsSchema], default: [] },
    currentInnings: { type: Number, default: 0 },
    result: { type: String, default: "" },
    winner: { type: Schema.Types.ObjectId, ref: "Team", default: null },
    summary: { type: String, default: "", maxlength: 1000 },
    // Snapshots of `innings` for undo. Never sent to the public API.
    undoStack: { type: [Schema.Types.Mixed], default: [], select: false },
  },
  { timestamps: true }
);

MatchSchema.index({ status: 1, startTime: 1 });

export const Match: Model<MatchDoc> =
  (mongoose.models.Match as Model<MatchDoc>) || mongoose.model<MatchDoc>("Match", MatchSchema);
