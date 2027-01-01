import { PipelineStage, Types } from "mongoose";
import PostModel from "@/models/Post.model";
import VoteModel, { Vote } from "@/models/Vote.model";
import { uploadKey } from "../uploads";
import type { MapPost } from "../../../types/hive-map";
import { sortBy } from "./feed";
import { addHeat, WEIGHT } from "./heat";
import type { Sort } from "./sorts";

const HOTTEST = 40;
export const MOST_HIVES = 19;
export const PER_HIVE = 7;
const ALSO = 3; // the first three of New and of Top are always on the map

type Found = {
  _id: Types.ObjectId;
  title: string;
  createdAt: Date;
  hotKey?: number;
  upVotes?: number;
  downVotes?: number;
  replyCount?: number;
  author: { username?: string }[];
  hive: { name: string }[];
  picture?: unknown;
};

/** The address in the first picture block, without loading the rest of the post. */
const PICTURE = {
  $let: {
    vars: {
      first: {
        $first: {
          $filter: {
            input: { $cond: [{ $isArray: "$content.blocks" }, "$content.blocks", []] },
            cond: { $eq: ["$$this.type", "image"] },
          },
        },
      },
    },
    in: "$$first.data.file.url",
  },
};

const first = (hiveId: string | null, sort: Sort, limit: number) =>
  [
    { $match: hiveId ? { hive: new Types.ObjectId(hiveId) } : {} },
    { $sort: sortBy(sort) },
    { $limit: limit },
    { $project: { title: 1, createdAt: 1, hotKey: 1, upVotes: 1, downVotes: 1, replyCount: 1, author: 1, hive: 1, picture: PICTURE } },
  ] satisfies PipelineStage[];

/** The hottest posts plus the first of New and of Top, in one call. A post can be in it twice. Null means every hive. */
export function hotNewAndTop(hiveId: string | null, hottest: number) {
  return [
    ...first(hiveId, "hot", hottest),
    { $unionWith: { coll: "posts", pipeline: first(hiveId, "new", ALSO) } },
    { $unionWith: { coll: "posts", pipeline: first(hiveId, "top", ALSO) } },
  ] satisfies PipelineStage[];
}

/** The posts on the map of a hive, hottest first. */
export const loadMapPosts = (hiveId: string, viewerId: string) => load(hotNewAndTop(hiveId, HOTTEST), viewerId);

/** The posts on the map of the hives: the hottest of all, and the hottest few of each of these hives. */
export const loadPostsOfHives = (hiveIds: string[], viewerId: string) =>
  load(
    [
      ...hotNewAndTop(null, HOTTEST),
      ...hiveIds.map((id) => ({ $unionWith: { coll: "posts", pipeline: first(id, "hot", PER_HIVE) } })),
    ],
    viewerId
  );

async function load(stages: PipelineStage[], viewerId: string): Promise<MapPost[]> {
  const found = await PostModel.aggregate<Found>([
    ...stages,
    {
      $lookup: {
        from: "users",
        localField: "author",
        foreignField: "_id",
        pipeline: [{ $project: { _id: 0, username: 1 } }],
        as: "author",
      },
    },
    {
      $lookup: {
        from: "hives",
        localField: "hive",
        foreignField: "_id",
        pipeline: [{ $project: { _id: 0, name: 1 } }],
        as: "hive",
      },
    },
    { $match: { "hive.0": { $exists: true } } }, // a post needs its hive to have an address
  ]);
  const posts = [...new Map(found.map((post) => [String(post._id), post])).values()];

  const mine = await VoteModel.find({ user: viewerId, post: { $in: posts.map((post) => post._id) } })
    .select("post type")
    .lean<Pick<Vote, "post" | "type">[]>();
  const voteOn = new Map(mine.map((vote) => [String(vote.post), vote.type]));

  return posts
    .map((post) => ({
      _id: String(post._id),
      title: post.title,
      author: post.author[0]?.username ?? "former member",
      hive: post.hive[0].name,
      image: uploadKey(post.picture) ? String(post.picture) : null,
      hotKey: post.hotKey ?? addHeat(null, WEIGHT.post, post.createdAt.getTime()),
      upVotes: Math.max(0, post.upVotes ?? 0),
      downVotes: Math.max(0, post.downVotes ?? 0),
      userVote: voteOn.get(String(post._id)) ?? null,
      replyCount: post.replyCount ?? 0,
      createdAt: post.createdAt.toISOString(),
    }))
    .sort((a, b) => b.hotKey - a.hotKey || (a._id < b._id ? 1 : -1));
}
