import { getAuthSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import { isId } from "@/lib/validators/id";
import CommentLikeModel from "@/models/CommentLike.model";

export async function POST(req: Request) {
    try {
      await dbConnect();
      const session = await getAuthSession();
      if (!session) {
        return Response.json({
          success: false,
          message: "Authentication required"
        }, { status: 401 });
      }
  
      const { commentId } = await req.json();
      if (!isId(commentId)) {
        return Response.json({
          success: false,
          message: "Comment ID is required"
        }, { status: 422 });
      }
  
      const existingLike = await CommentLikeModel.findOne({
        user: session.user.id,
        comment: commentId
      });
  
      if (existingLike) {
        await CommentLikeModel.deleteOne({
          user: session.user.id,
          comment: commentId
        });
        
        return Response.json({
          success: true,
          action: 'un-liked'
        });
      } else {
        await CommentLikeModel.create({
          user: session.user.id,
          comment: commentId,
          type: 'like'
        });
        
        return Response.json({
          success: true,
          action: 'liked'
        });
      }
  
    } catch (error) {
      console.error("Error toggling comment like:", error);
      return Response.json({
        success: false,
        message: "Failed to toggle like"
      }, { status: 500 });
    }
  }