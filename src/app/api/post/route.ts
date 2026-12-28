import { getAuthSession } from "@/lib/auth";
import { getViewer } from "@/lib/guest";
import dbConnect from "@/lib/dbConnect";
import HiveModel from "@/models/Hives.model";
import PostModel from "@/models/Post.model";
import SavedPostModel, { SavedPost } from "@/models/SavedPost.model";
import SubscriptionModel, { Subscription } from "@/models/Subscription.model";
import UserModel from "@/models/User.model";
import VoteModel, { Vote } from "@/models/Vote.model";
import { afterCursor, cursorAfter, cursorSchema, sortBy } from "@/lib/hive/feed";
import { Sort, SORTS } from "@/lib/hive/sorts";
import { SEARCH_MAX, titleFilter } from "@/lib/search";
import { Types } from "mongoose";
import { ZodError, z } from "zod";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).catch(10),
  sort: z.enum(SORTS).catch("hot"),
  cursor: cursorSchema.nullable(),
  type: z
    .union([
      z.literal("feed"),
      z.literal("hive"),
      z.literal("saved"),
      z.literal("user-posts"),
    ])
    .optional()
    .default("feed"),
  hiveName: z.string().nullable().optional(),
  username: z.string().nullable().optional(),
  q: z.string().trim().max(SEARCH_MAX).optional(),
});

export async function GET(req: Request) {
  try {
    await dbConnect();
    const url = new URL(req.url);
    const session = await getAuthSession();

    const { limit, sort, cursor, type, hiveName, username, q } = querySchema.parse(
      {
        limit: url.searchParams.get("limit"),
        sort: url.searchParams.get("sort"),
        cursor: url.searchParams.get("cursor"),
        type: url.searchParams.get("type") ?? undefined,
        hiveName: url.searchParams.get("hiveName"),
        username: url.searchParams.get("username"),
        q: url.searchParams.get("q") ?? undefined,
      }
    );

    const whereClause: any = {};
    
    switch (type) {
      case "hive":
        if (!hiveName) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Hive Name is required for hive posts.",
            }),
            { status: 400 }
          );
        }
        const hive = await HiveModel.findOne({ name: hiveName }).select("_id");
        if (!hive) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Hive not found",
            }),
            { status: 404 }
          );
        }
        whereClause.hive = hive._id;
        break;
      case "saved":
        if (!session) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Authentication required for saved posts.",
            }),
            { status: 401 }
          );
        }
        const savedPosts = await SavedPostModel.find<SavedPost>({
          user: session.user.id,
        }).select("post");
        if (!savedPosts || !savedPosts.length) {
          return new Response(
            JSON.stringify({
              success: true,
              posts: [],
              nextCursor: null,
            }),
            { status: 200 }
          );
        }
        whereClause._id = {
          $in: savedPosts.map((savedPost) => savedPost.post),
        };
        break;
      case "user-posts":
        if (!username) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "Username is required for user's posts",
            }),
            { status: 400 }
          );
        }
        const targetUser = await UserModel.findOne({
          username: username,
        }).select("_id");
        if (!targetUser) {
          return new Response(
            JSON.stringify({
              success: false,
              message: "User not found",
            }),
            { status: 404 }
          );
        }
        whereClause.author = targetUser._id;
        break;
      case "feed":
      default:
        if (session) {
          const followedCommunities =
            await SubscriptionModel.find<Subscription>({
              user: session.user.id,
            });
          const followedCommunitiesIds = followedCommunities.map((com) =>
            com.hive
          );
          if (followedCommunitiesIds.length > 0) {
            whereClause.hive = { $in: followedCommunitiesIds };
          }
        }
        break;
    }
    if (q) whereClause.title = titleFilter(q);
    // saved posts and profiles are always newest first
    const order: Sort = type === "feed" || type === "hive" ? sort : "new";
    const filter = cursor ? { $and: [whereClause, afterCursor(order, cursor)] } : whereClause;

    const found = await PostModel.find(filter)
      .sort(sortBy(order))
      .limit(limit + 1) // one extra tells us whether there is another page
      .populate("hive", "_id name description")
      .populate("author", "_id name username image")
      .lean<(Record<string, unknown> & { _id: Types.ObjectId })[]>();
    const page = found.slice(0, limit);

    const viewer = await getViewer();
    const myVotes = viewer
      ? await VoteModel.find({ user: viewer.id, post: { $in: page.map((post) => post._id) } })
          .select("post type")
          .lean<Pick<Vote, "post" | "type">[]>()
      : [];
    const voteOn = new Map(myVotes.map((vote) => [String(vote.post), vote.type]));

    return Response.json({
      success: true,
      posts: page.map((post) => ({
        ...post,
        upVotes: post.upVotes ?? 0,
        downVotes: post.downVotes ?? 0,
        replyCount: post.replyCount ?? 0,
        userVote: voteOn.get(String(post._id)) ?? null,
      })),
      nextCursor: found.length > limit ? cursorAfter(order, page[page.length - 1]) : null,
    });
  } catch (error) {
    console.log("Failed to fetch posts: ", error);

    if (error instanceof ZodError) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Invalid input parameters",
          errors: error.errors,
        }),
        { status: 422 }
      );
    }

    return new Response(
      JSON.stringify({
        success: false,
        message: "Something went wrong while fetching posts.",
      }),
      { status: 500 }
    );
  }
}
