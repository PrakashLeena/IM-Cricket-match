import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { PLAYER_ROLES, TEAM_STATUSES } from "@/lib/site";

const PlayerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    role: { type: String, enum: PLAYER_ROLES, required: true },
  },
  { _id: true }
);

const TeamSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    nameKey: { type: String, required: true, unique: true }, // lower-cased name for uniqueness
    shortName: { type: String, trim: true, maxlength: 5 },
    captainName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    players: { type: [PlayerSchema], default: [] },
    status: { type: String, enum: TEAM_STATUSES, default: "pending", index: true },
  },
  { timestamps: true }
);

export type TeamDoc = InferSchemaType<typeof TeamSchema> & { _id: mongoose.Types.ObjectId };

export const Team: Model<TeamDoc> =
  (mongoose.models.Team as Model<TeamDoc>) || mongoose.model<TeamDoc>("Team", TeamSchema);
