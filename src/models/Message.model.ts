import mongoose, { Schema, Types } from "mongoose";

export interface Message {
  _id: Types.ObjectId;
  hive: Types.ObjectId;
  user: Types.ObjectId;
  content: string;
  createdAt: Date;
}

const messageSchema = new Schema<Message>(
  {
    hive: { type: Schema.Types.ObjectId, ref: "Hive", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true }
);

messageSchema.index({ hive: 1, createdAt: -1 });

const MessageModel =
  (mongoose.models.Message as mongoose.Model<Message>) ||
  mongoose.model<Message>("Message", messageSchema);
export default MessageModel;
