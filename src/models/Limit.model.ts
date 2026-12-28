import mongoose, { Schema } from "mongoose";

/** A counter that removes itself. It lives in the database because every request may reach a different server. */
export interface Limit {
  _id: string;
  count: number;
  expiresAt: Date;
}

const limitSchema = new Schema<Limit>({
  _id: { type: String, required: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
});

limitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const LimitModel =
  (mongoose.models.Limit as mongoose.Model<Limit>) || mongoose.model<Limit>("Limit", limitSchema);
export default LimitModel;
