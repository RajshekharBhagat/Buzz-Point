import { Types } from "mongoose";
import MessageModel, { Message } from "@/models/Message.model";
import PresenceModel, { Presence } from "@/models/Presence.model";
import SubscriptionModel from "@/models/Subscription.model";
import UserModel from "@/models/User.model";
import type { MapBee } from "../../types/hive-map";
import type { ChatMessage } from "../../types/live";
import type { Viewer } from "./guest";
import { movesTo, ONLINE_MS, seatNow } from "./hive/seats";

const MAX_BEES = 200;
const HISTORY = 50;
// Messages are saved by several servers at once and can appear slightly out of
// order. Each request looks back a little, and the browser ignores repeats.
const OVERLAP_MS = 5_000;

export const isMember = async (userId: string, hiveId: string) =>
  !!(await SubscriptionModel.exists({ user: userId, hive: hiveId }));

const isHere = (hiveId: string | null, now: number) => ({
  ...(hiveId && { hive: hiveId }),
  seenAt: { $gt: new Date(now - ONLINE_MS) },
});

/** Writes a person's presence row and returns the row as it was before. */
async function savePresence(viewer: Viewer, hiveId: string, change: Partial<Presence>) {
  const save = () =>
    PresenceModel.findOneAndUpdate(
      { hive: hiveId, user: viewer.id },
      { $set: { name: viewer.name, guest: viewer.guest, ...change } },
      { upsert: true, new: false }
    ).lean<Presence | null>();
  try {
    return await save();
  } catch (error) {
    // two tabs opened at the same moment: the other one created the row
    if ((error as { code?: number }).code !== 11000) throw error;
    return save();
  }
}

/** Records that this person is here and returns how many people are. */
export async function touchPresence(viewer: Viewer, hiveId: string) {
  const now = Date.now();
  await savePresence(viewer, hiveId, { seenAt: new Date(now) });
  return PresenceModel.countDocuments(isHere(hiveId, now));
}

/** True if this person was already on this cell. Most calls end here, after one small write. */
export async function stayOnCell(viewer: Viewer, hiveId: string, post: string | null) {
  const now = new Date();
  const { matchedCount } = await PresenceModel.updateOne(
    { hive: hiveId, user: viewer.id, post, seatAt: { $gt: new Date(now.getTime() - ONLINE_MS) } },
    { $set: { seenAt: now, seatAt: now } }
  );
  return matchedCount > 0;
}

export const hasPresence = async (viewer: Viewer, hiveId: string) =>
  !!(await PresenceModel.exists({ hive: hiveId, user: viewer.id }));

/** Puts someone on a cell and returns what changed. */
export async function moveToCell(viewer: Viewer, hiveId: string, post: string | null) {
  const now = new Date();
  const before = await savePresence(viewer, hiveId, {
    post: post ? new Types.ObjectId(post) : null,
    seatAt: now,
    seenAt: now,
  });
  return movesTo(post, before, now.getTime());
}

/** Everyone in every hive. Someone with two hives open counts once, where they moved last. */
export async function getAllBees(): Promise<{ bees: MapBee[]; online: number }> {
  const now = Date.now();
  const [found] = await PresenceModel.aggregate<{ rows: Presence[]; online: { n: number }[] }>([
    { $match: isHere(null, now) },
    { $sort: { seatAt: -1 } },
    { $group: { _id: "$user", row: { $first: "$$ROOT" } } },
    { $sort: { _id: 1 } }, // a steady order, so the same people stay on the map
    { $replaceWith: "$row" },
    { $facet: { rows: [{ $limit: MAX_BEES }], online: [{ $count: "n" }] } },
  ]);
  return { bees: found.rows.map((row) => toBee(row, now)), online: found.online[0]?.n ?? 0 };
}

const toBee = (row: Presence, now: number): MapBee => ({
  id: String(row.user),
  name: row.name,
  guest: row.guest,
  post: seatNow(row, now),
});

/** Everyone in the hive, members and guests. */
export async function getBees(hiveId: string): Promise<{ bees: MapBee[]; online: number }> {
  const now = Date.now();
  const rows = await PresenceModel.find(isHere(hiveId, now))
    .select("user name guest post seatAt")
    .sort({ user: 1 }) // a steady order, so the same people stay on the map
    .limit(MAX_BEES)
    .lean<Presence[]>();
  const online = rows.length < MAX_BEES ? rows.length : await PresenceModel.countDocuments(isHere(hiveId, now));
  return { bees: rows.map((row) => toBee(row, now)), online };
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
