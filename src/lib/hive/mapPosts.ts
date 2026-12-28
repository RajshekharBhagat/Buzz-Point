import { PipelineStage, Types } from "mongoose";
import PostModel from "@/models/Post.model";
import VoteModel, { Vote } from "@/models/Vote.model";
import type { MapPost } from "../../../types/hive-map";
import { sortBy } from "./feed";
import { addHeat, WEIGHT } from "./heat";
import type { Sort } from "./sorts";

const HOTTEST = 40;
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
};

/** The hottest posts plus the first of New and of Top, in one call. A post can be in it twice. */
export function hotNewAndTop(hiveId: string, hottest: number) {
  const first = (sort: Sort, limit: number) =>
    [
      { $match: { hive: new Types.ObjectId(hiveId) } },
      { $sort: sortBy(sort) },
      { $limit: limit },
      { $project: { title: 1, createdAt: 1, hotKey: 1, upVotes: 1, downVotes: 1, replyCount: 1, author: 1 } },
    ] satisfies PipelineStage[];
  return [
    ...first("hot", hottest),
    { $unionWith: { coll: "posts", pipeline: first("new", ALSO) } },
    { $unionWith: { coll: "posts", pipeline: first("top", ALSO) } },
  ] satisfies PipelineStage[];
}

/** The posts on the map, hottest first. */
export async function loadMapPosts(hiveId: string, viewerId: string): Promise<MapPost[]> {
  const found = await PostModel.aggregate<Found>([
    ...hotNewAndTop(hiveId, HOTTEST),
    {
      $lookup: {
        from: "users",
        localField: "author",
        foreignField: "_id",
        pipeline: [{ $project: { _id: 0, username: 1 } }],
        as: "author",
      },
    },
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
      hotKey: post.hotKey ?? addHeat(null, WEIGHT.post, post.createdAt.getTime()),
      upVotes: Math.max(0, post.upVotes ?? 0),
      downVotes: Math.max(0, post.downVotes ?? 0),
      userVote: voteOn.get(String(post._id)) ?? null,
      replyCount: post.replyCount ?? 0,
      createdAt: post.createdAt.toISOString(),
    }))
    .sort((a, b) => b.hotKey - a.hotKey || (a._id < b._id ? 1 : -1));
}
