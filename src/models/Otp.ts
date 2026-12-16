import mongoose, { Schema, type Model } from "mongoose";

/**
 * One-time passcodes. Codes are stored hashed and auto-expire via a TTL index.
 * `payload` carries the pending registration until the code is verified.
 */
export interface OtpDoc {
  _id: mongoose.Types.ObjectId;
  email: string;
  purpose: "register" | "manage";
  codeHash: string;
  attempts: number;
  payload?: unknown;
  expiresAt: Date;
  createdAt: Date;
}

const OtpSchema = new Schema<OtpDoc>(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    purpose: { type: String, enum: ["register", "manage"], required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    payload: { type: Schema.Types.Mixed },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

OtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
OtpSchema.index({ email: 1, purpose: 1, createdAt: -1 });

export const Otp: Model<OtpDoc> =
  (mongoose.models.Otp as Model<OtpDoc>) || mongoose.model<OtpDoc>("Otp", OtpSchema);
