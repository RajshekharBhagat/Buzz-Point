import { cache } from "react";
import type { FeedPost } from "@/hooks/use-post";
import { getAuthSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import { isId } from "@/lib/validators/id";
import PostModel from "@/models/Post.model";
import VoteModel, { Vote } from "@/models/Vote.model";
import { getHive } from "./getHive";

/** A post of this hive in the shape the feed uses, or null. */
export const getPost = cache(async (nameInUrl: string, postId: string): Promise<FeedPost | null> => {
  const hive = await getHive(nameInUrl);
  if (!hive || !isId(postId)) return null;
  await dbConnect();
  const [session, post] = await Promise.all([
    getAuthSession(),
    PostModel.findOne({ _id: postId, hive: hive._id }).populate("author", "_id name username image").lean() as any,
  ]);
  if (!post) return null;
  const vote = session?.user?.id
    ? await VoteModel.findOne({ post: postId, user: session.user.id }).select("type").lean<Pick<Vote, "type">>()
    : null;

  // turns ids and dates into text, as the API does
  return JSON.parse(
    JSON.stringify({
      ...post,
      hive: { _id: hive._id, name: hive.name },
      upVotes: post.upVotes ?? 0,
      downVotes: post.downVotes ?? 0,
      replyCount: post.replyCount ?? 0,
      userVote: vote?.type ?? null,
    })
  );
});
