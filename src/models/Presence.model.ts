import mongoose, { Schema, Types } from "mongoose";

/** One row per member per hive, refreshed while they have the page open. */
export interface Presence {
  hive: Types.ObjectId;
  user: Types.ObjectId;
  seenAt: Date;
}

const presenceSchema = new Schema<Presence>({
  hive: { type: Schema.Types.ObjectId, ref: "Hive", required: true },
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  seenAt: { type: Date, required: true },
});

presenceSchema.index({ hive: 1, user: 1 }, { unique: true });
// MongoDB removes people who left, so the collection stays small
presenceSchema.index({ seenAt: 1 }, { expireAfterSeconds: 120 });

const PresenceModel =
  (mongoose.models.Presence as mongoose.Model<Presence>) ||
  mongoose.model<Presence>("Presence", presenceSchema);
export default PresenceModel;
