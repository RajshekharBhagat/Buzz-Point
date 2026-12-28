import { getAuthSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import { changePost, logEvent } from "@/lib/hive/activity";
import { WEIGHT } from "@/lib/hive/heat";
import CommentModel, { Comment } from "@/models/Comment.model";
import CommentLikeModel from "@/models/CommentLike.model";
import PostModel from "@/models/Post.model";
import { createCommentSchema, getCommentSchema } from "@/validators/comments.validators";

type PopulatedComment = Omit<Comment, "author"> & {
  author: {
    _id: string;
    name: string;
    username: string;
    image: string;
  };
  likeCount: number;
  userLike: string | null;
  replyCount: number;
  replies: PopulatedComment[];
};

type NestedComment = {
  _id: string;
  content: string;
  author: {
    _id: string;
    name: string;
    username: string;
    image: string;
  };
  post: string;
  parentComment?: string;
  createdAt: Date;
  updatedAt: Date;
  likeCount: number;
  userLike: string | null;
  replyCount: number;
  replies: NestedComment[];
  depth: number;
  isCollapsed: boolean;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const parsed = getCommentSchema.safeParse({
      postId: url.searchParams.get("postId"),
      page: url.searchParams.get("page"),
      limit: url.searchParams.get("limit"),
    });

    if (!parsed.success) {
      return new Response(JSON.stringify({
        success: false,
        message: "Invalid Input",
      }), { status: 422 });
    }

    const { postId, limit, page } = parsed.data;
    await dbConnect();
    const session = await getAuthSession();
    const skip = (page - 1) * limit;

    const topLevelComment = await CommentModel.find({
      post: postId,
      parentComment: null,
    }).populate("author", "_id name username image").sort({ createdAt: -1 }).skip(skip).limit(limit).lean();

    const commentTree = await Promise.all(
      topLevelComment.map(async (comment) => {
        return await buildCommentTree(comment, session?.user.id, 0, 3);
      })
    );

    return new Response(JSON.stringify({
      success: true,
      message: "Comments fetched successfully",
      data: commentTree,
      pagination: {
        page,
        limit,
        hasMore: topLevelComment.length === limit,
      },
    }), { status: 200 });

  } catch (error) {
    console.error("Failed to fetch comments: ", error);
    return new Response(JSON.stringify({
      success: false,
      message: "Failed to fetch comments",
    }), { status: 500 });
  }
}

async function buildCommentTree(
  comment: any,
  userId?: string,
  depth: number = 0,
  maxDepth: number = 3,
): Promise<NestedComment> {

  const likeCount = await CommentLikeModel.countDocuments({
    comment: comment._id,
    type: "like",
  });

  let userLike = null;
  if (userId) {
    const userLikeDoc = await CommentLikeModel.findOne({
      user: userId,
      comment: comment._id,
    });
    userLike = userLikeDoc?.type || null;
  }

  const replyCount = await CommentModel.countDocuments({
    parentComment: comment._id,
  });

  let replies: NestedComment[] = [];
  if (depth < maxDepth) {
    const replyDoc = await CommentModel.find(
      {
        parentComment: comment._id,
      }).populate("author", "_id name username image").sort({ createdAt: -1 }).limit(3).lean();

    replies = await Promise.all(
      replyDoc.map(async (reply) => {
        return await buildCommentTree(reply, userId, depth + 1, maxDepth);
      })
    );
  }

  return {
    ...comment,
    likeCount,
    userLike,
    replyCount,
    replies,
    depth,
    isCollapsed: depth >= maxDepth && replyCount > 0,
  };
}


// export async function GET(req: Request) {
//   try {
//     const url = new URL(req.url);
//     const parsed = getCommentSchema.safeParse({
//       postId: url.searchParams.get("postId"),
//       page: url.searchParams.get("page"),
//       limit: url.searchParams.get("limit"),
//     });

//     if (!parsed.success) {
//       return new Response(
//         JSON.stringify({
//           success: false,
//           message: "Invalid Input",
//         }),
//         { status: 422 }
//       );
//     }
//     const { postId, limit, page } = parsed.data;
//     await dbConnect();
//     const session = await getAuthSession();
//     const skip = (page - 1) * limit;

//     const topLevelComment = await CommentModel.find({
//       post: postId,
//       parentComment: null,
//     })
//       .populate("author", "_id name username image")
//       .sort({ createdAt: -1 })
//       .skip(skip)
//       .limit(limit)
//       .lean();

//     const commentWithReplies = await Promise.all(
//       topLevelComment.map(async (comment) => {
//         const extendedComment = await populateCommentData(
//           comment,
//           session?.user.id
//         );
//         return extendedComment;
//       })
//     );

//     return new Response(
//       JSON.stringify({
//         success: true,
//         data: commentWithReplies,
//         pagination: {
//           page,
//           limit,
//           hasMore: topLevelComment.length === limit,
//         },
//       }),
//       { status: 200 }
//     );
//   } catch (error) {
//     console.error("Failed to fetch comments: ", error);
//     return new Response(
//       JSON.stringify({
//         success: false,
//         message: "Failed to fetch comments",
//       }),
//       { status: 500 }
//     );
//   }
// }

async function populateCommentData(
  comment: any,
  userId?: string
): Promise<PopulatedComment> {
  const likeCount = await CommentLikeModel.countDocuments({
    comment: comment._id,
    type: "like",
  });

  let userLike = null;
  if (userId) {
    const userLikeDoc = await CommentLikeModel.findOne({
      user: userId,
      comment: comment._id,
    });
    userLike = userLikeDoc?.type || null;
  }

  const replyCount = await CommentModel.countDocuments({
    parentComment: comment._id,
  });

  const replies = await CommentModel.find({
    parentComment: comment._id,
  })
    .populate("author", "_id name username image")
    .sort({ createdAt: -1 })
    .limit(3)
    .lean();

  const populatedReplies = await Promise.all(
    replies.map(async (reply) => {
      return await populateCommentData(reply, userId);
    })
  );

  return {
    ...comment,
    likeCount,
    userLike,
    replyCount,
    replies: populatedReplies,
  };
}

export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session || !session.user) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Unauthorized Request",
        }),
        { status: 401 }
      )
    }
    const body = await req.json();
    const parsed = createCommentSchema.safeParse(body);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({
          success: false,
          message: "Invalid Input",
        }),
        { status: 422 }
      )
    }
    const { content, postId, parentCommentId } = parsed.data;
    await dbConnect();
    const post = await PostModel.findById(postId);
    if (!post) {
      return new Response(JSON.stringify({
        success: false,
        message: "Post not found",
      }), { status: 404 });
    }
    if (parentCommentId) {
      const parentComment = await CommentModel.findById(parentCommentId);
      if (!parentComment) {
        return new Response(JSON.stringify({
          success: false,
          message: "Parent comment not found",
        }), { status: 404 });
      }
      if (parentComment.post.toString() !== postId) {
        return new Response(JSON.stringify({
          success: false,
          message: "Parent comment does not belong to this post",
        }), { status: 400 });
      }
    }
    const comment = new CommentModel({
      content: content,
      author: session.user.id,
      post: postId,
      parentComment: parentCommentId,
    });

    await comment.save();
    const at: Date = comment.createdAt;
    await Promise.all([
      changePost(postId, { replies: 1, warm: { weight: WEIGHT.reply, at: at.getTime() } }),
      logEvent({ hive: post.hive, kind: "reply", actor: session.user.id, post: postId, at }),
    ]);

    const populatedComment = await CommentModel.findById(comment._id).populate("author", "_id name username image").lean();
    return new Response(JSON.stringify({
      success: true,
      message: "Comment Created Successfully",
      data: populatedComment,
    }), { status: 201 });

  } catch (error) {
    console.error("Failed to create comment: ", error);
    return new Response(
      JSON.stringify({
        success: false,
        message: "Failed to create comment",
      }),
      { status: 500 }
    );
  }
}
