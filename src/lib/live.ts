import { Types } from "mongoose";
import MessageModel, { Message } from "@/models/Message.model";
import PresenceModel from "@/models/Presence.model";
import SubscriptionModel from "@/models/Subscription.model";
import UserModel from "@/models/User.model";
import type { ChatMessage } from "../../types/live";

// Someone counts as online until they have been silent this long.
const ONLINE_MS = 25_000;
const HISTORY = 50;
// Messages are saved by several servers at once and can appear slightly out of
// order. Each request looks back a little, and the browser ignores repeats.
const OVERLAP_MS = 5_000;

export const isMember = async (userId: string, hiveId: string) =>
  !!(await SubscriptionModel.exists({ user: userId, hive: hiveId }));

/** Records that this member is here and returns how many people are. */
export async function touchPresence(userId: string, hiveId: string) {
  const now = Date.now();
  try {
    await PresenceModel.updateOne(
      { hive: hiveId, user: userId },
      { $set: { seenAt: new Date(now) } },
      { upsert: true }
    );
  } catch (error) {
    // two tabs opened at the same moment: the other one created the row
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  return PresenceModel.countDocuments({ hive: hiveId, seenAt: { $gt: new Date(now - ONLINE_MS) } });
}

/** Adds public names. Emails are never read here. */
export async function withAuthors(messages: Message[]): Promise<ChatMessage[]> {
  const users = await UserModel.find({ _id: { $in: messages.map((m) => m.user) } })
    .select("name username")
    .lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return messages.map((m) => {
    const author = byId.get(String(m.user));
    return {
      _id: String(m._id),
      user: String(m.user),
      content: m.content,
      createdAt: m.createdAt.toISOString(),
      author: { username: author?.username, name: author?.name },
    };
  });
}

/** The latest messages, or only those since a moment the browser already has. */
export async function getMessages(hiveId: string, since?: Date) {
  const query = MessageModel.find({
    hive: new Types.ObjectId(hiveId),
    ...(since && { createdAt: { $gt: new Date(since.getTime() - OVERLAP_MS) } }),
  });
  const messages = await query.sort({ createdAt: -1 }).limit(HISTORY).lean<Message[]>();
  return withAuthors(messages.reverse());
}
