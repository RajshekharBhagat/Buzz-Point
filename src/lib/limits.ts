import LimitModel from "@/models/Limit.model";
import { networkKey } from "./network";
import type { Viewer } from "./guest";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Counts one more and returns the total. The counter disappears after `ms`. */
async function count(key: string, ms: number): Promise<number> {
  const add = () =>
    LimitModel.findOneAndUpdate(
      { _id: key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + ms) } },
      { upsert: true, new: true }
    ).lean<{ count: number }>();
  try {
    return (await add())!.count;
  } catch (error) {
    // two first requests at the same moment: the counter exists now
    if ((error as { code?: number }).code !== 11000) throw error;
    return (await add())!.count;
  }
}

/** True while there have been at most `max` of these in the current stretch of `ms`. */
const within = async (key: string, max: number, ms: number) =>
  (await count(`${key}:${Math.floor(Date.now() / ms)}`, ms)) <= max;

const network = (req: Request) => networkKey(req.headers, process.env.NEXTAUTH_SECRET!);

/**
 * Guest votes: 20 a minute for each guest, so nobody can hammer the button.
 * Clearing cookies makes a new guest, so the network counts too: 60 votes a
 * minute, and 20 a day on any one post. A class or an office shares a network
 * and can still vote together, but one person cannot decide a post alone.
 */
export async function guestMayVote(req: Request, guestId: string, postId: string) {
  const from = network(req);
  const checks = await Promise.all([
    within(`vote:${guestId}`, 20, MINUTE),
    within(`vote:${from}`, 60, MINUTE),
    within(`vote:${from}:${postId}`, 20, DAY),
  ]);
  return checks.every(Boolean);
}

/** New guests per network, so one script cannot fill a hive with invented people. */
export const guestMayArrive = (req: Request) => within(`arrive:${network(req)}`, 60, HOUR);

/** Moving is free, but only this many moves a minute are written to the log or add heat. */
export const moveCounts = (viewer: Viewer) => within(`move:${viewer.id}`, 30, MINUTE);

/**
 * True the first time in three hours that this person opens this post.
 * Guests can become someone new, so their network has a limit for each post as well.
 */
export async function isFirstVisit(req: Request, viewer: Viewer, postId: string) {
  if ((await count(`visit:${viewer.id}:${postId}`, 3 * HOUR)) > 1) return false;
  return !viewer.guest || within(`visit:${network(req)}:${postId}`, 10, 3 * HOUR);
}
