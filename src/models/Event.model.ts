import mongoose, { Schema, Types } from "mongoose";

/** One small line per thing that happened in a hive. Replay reads these. */
export interface ActivityEvent {
  hive: Types.ObjectId;
  kind: "post" | "vote" | "unvote" | "reply" | "move" | "chat";
  actor: Types.ObjectId;
  post?: Types.ObjectId;
  at: Date;
  /** on "unvote": when the withdrawn vote was counted */
  since?: Date;
  /** on "move": this person was here recently, so the visit added no heat */
  again?: boolean;
}

const eventSchema = new Schema<ActivityEvent>({
  hive: { type: Schema.Types.ObjectId, ref: "Hive", required: true },
  kind: { type: String, enum: ["post", "vote", "unvote", "reply", "move", "chat"], required: true },
  actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
  post: { type: Schema.Types.ObjectId, ref: "Post" },
  at: { type: Date, required: true },
  since: { type: Date },
  again: { type: Boolean },
});

eventSchema.index({ hive: 1, at: 1 });
eventSchema.index({ post: 1 });
// replay needs one day; a month is kept
eventSchema.index({ at: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

const EventModel =
  (mongoose.models.Event as mongoose.Model<ActivityEvent>) ||
  mongoose.model<ActivityEvent>("Event", eventSchema);
export default EventModel;
