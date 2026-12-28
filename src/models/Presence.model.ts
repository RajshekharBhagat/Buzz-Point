import mongoose, { Schema, Types } from "mongoose";

/** One row per person per hive, refreshed while they have the page open. */
export interface Presence {
  hive: Types.ObjectId;
  /** a member, or the id in a guest's cookie */
  user: Types.ObjectId;
  name: string;
  guest: boolean;
  /** the post they are on, as of seatAt. Someone who only has the chat open has none. */
  post: Types.ObjectId | null;
  seatAt?: Date;
  seenAt: Date;
}

const presenceSchema = new Schema<Presence>({
  hive: { type: Schema.Types.ObjectId, ref: "Hive", required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  guest: { type: Boolean, default: false },
  post: { type: Schema.Types.ObjectId, ref: "Post", default: null },
  seatAt: { type: Date },
  seenAt: { type: Date, required: true },
});

presenceSchema.index({ hive: 1, user: 1 }, { unique: true });
// who is here now
presenceSchema.index({ hive: 1, seenAt: -1 });
// Kept a little longer than a replay, which needs to know when people left.
presenceSchema.index({ seenAt: 1 }, { expireAfterSeconds: 25 * 60 * 60 });

const PresenceModel =
  (mongoose.models.Presence as mongoose.Model<Presence>) ||
  mongoose.model<Presence>("Presence", presenceSchema);
export default PresenceModel;
