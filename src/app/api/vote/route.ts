import dbConnect from "@/lib/dbConnect";
import { getViewer } from "@/lib/guest";
import { changePost, logEvent } from "@/lib/hive/activity";
import { WEIGHT } from "@/lib/hive/heat";
import { guestMayVote } from "@/lib/limits";
import { readJson } from "@/lib/readJson";
import { PostVoteValidator } from "@/lib/validators/post";
import PostModel from "@/models/Post.model";
import VoteModel, { Vote } from "@/models/Vote.model";
import type { VoteState } from "../../../../types/vote";

type SavedVote = Pick<Vote, "type" | "updatedAt"> & { _id: string };

const heat = (at: Date) => ({ weight: WEIGHT.vote, at: at.getTime() });

/**
 * Members and guests vote here. Voting the same way twice takes the vote back; voting the other way switches it.
 * Every step only counts if the database confirms that this request made the
 * change, so simultaneous clicks cannot count twice.
 */
export async function PATCH(req: Request) {
  const viewer = await getViewer();
  if (!viewer) {
    return Response.json({ success: false, message: "Unauthorized Request" }, { status: 401 });
  }
  const parsed = PostVoteValidator.safeParse(await readJson(req));
  if (!parsed.success) {
    return Response.json({ success: false, message: "Invalid Input" }, { status: 422 });
  }
  const { voteType } = parsed.data;
  const postId = parsed.data.postId.toLowerCase(); // one spelling, because votes are counted per post
  const user = viewer.id;
  const up = voteType === "upVote";

  try {
    await dbConnect();
    const post = await PostModel.findById(postId).select("hive").lean<{ hive: string }>();
    if (!post) {
      return Response.json({ success: false, message: "Post not found." }, { status: 404 });
    }
    if (viewer.guest && !(await guestMayVote(req, user, postId))) {
      return Response.json(
        { success: false, message: "That's a lot of votes. Please try again later." },
        { status: 429 }
      );
    }
    const log = (kind: "vote" | "unvote", at: Date, since?: Date) =>
      logEvent({ hive: post.hive, kind, actor: user, post: postId, at, ...(since && { since }) });

    const existing = await VoteModel.findOne({ post: postId, user }).lean<SavedVote>();
    if (!existing) {
      try {
        const vote = await VoteModel.create({ post: postId, user, type: voteType });
        await changePost(postId, up ? { up: 1, warm: heat(vote.updatedAt) } : { down: 1 });
        if (up) await log("vote", vote.updatedAt);
      } catch (error) {
        // another request from the same person was first, and that one counts
        if ((error as { code?: number }).code !== 11000) throw error;
      }
    } else if (existing.type === voteType) {
      const { deletedCount } = await VoteModel.deleteOne({
        _id: existing._id,
        type: voteType,
        updatedAt: existing.updatedAt,
      });
      if (deletedCount) {
        await changePost(postId, up ? { up: -1, cool: heat(existing.updatedAt) } : { down: -1 });
        if (up) await log("unvote", new Date(), existing.updatedAt);
      }
    } else {
      const now = new Date();
      const { modifiedCount } = await VoteModel.updateOne(
        { _id: existing._id, type: existing.type, updatedAt: existing.updatedAt },
        { $set: { type: voteType, updatedAt: now } },
        { timestamps: false }
      );
      if (modifiedCount) {
        await changePost(
          postId,
          up ? { up: 1, down: -1, warm: heat(now) } : { up: -1, down: 1, cool: heat(existing.updatedAt) }
        );
        if (up) await log("vote", now);
        else await log("unvote", now, existing.updatedAt);
      }
    }

    const [counts, mine] = await Promise.all([
      PostModel.findById(postId).select("upVotes downVotes").lean<{ upVotes?: number; downVotes?: number }>(),
      VoteModel.findOne({ post: postId, user }).select("type").lean<Pick<Vote, "type">>(),
    ]);
    const data: VoteState = {
      upVotes: counts?.upVotes ?? 0,
      downVotes: counts?.downVotes ?? 0,
      userVote: mine?.type ?? null,
    };
    return Response.json({ success: true, data });
  } catch (error) {
    console.error("Failed to vote: ", error);
    return Response.json({ success: false, message: "Something went wrong. Please try again." }, { status: 500 });
  }
}
