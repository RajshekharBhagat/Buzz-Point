import { Types } from "mongoose";
import HiveModel from "@/models/Hives.model";
import PostModel from "@/models/Post.model";
import SubscriptionModel from "@/models/Subscription.model";
import { sortBy } from "./feed";
import { loadPostsOfHives, MOST_HIVES } from "./mapPosts";

const KEEP_MS = 60_000;
let biggest: { ids: string[]; until: number } | null = null;

/** The hives with the most members. Counting everyone is slow, and the answer hardly changes, so it is kept for a minute. */
async function biggestHives() {
  if (biggest && biggest.until > Date.now()) return biggest.ids;
  const rows = await SubscriptionModel.aggregate<{ _id: Types.ObjectId }>([
    { $group: { _id: "$hive", members: { $sum: 1 } } },
    { $sort: { members: -1, _id: 1 } },
    { $limit: MOST_HIVES },
  ]);
  biggest = { ids: rows.map((row) => String(row._id)), until: Date.now() + KEEP_MS };
  return biggest.ids;
}

/** The hives on the map of the hives, hottest first, and their posts. Big hives fill the places that are left. */
export async function loadWorld(viewerId: string) {
  const [hot, big] = await Promise.all([
    PostModel.find().sort(sortBy("hot")).limit(40).select("hive").lean<{ hive: Types.ObjectId }[]>(),
    biggestHives(),
  ]);
  const ids = [...new Set([...hot.map((post) => String(post.hive)), ...big])].slice(0, MOST_HIVES);
  const [found, posts] = await Promise.all([
    HiveModel.find({ _id: { $in: ids } }).select("name").lean<{ _id: Types.ObjectId; name: string }[]>(),
    loadPostsOfHives(ids, viewerId),
  ]);
  const names = new Map(found.map((hive) => [String(hive._id), hive.name]));
  return { hives: ids.flatMap((id) => names.get(id) ?? []), posts };
}
