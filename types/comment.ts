export interface NestedComment {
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
    isCollapsed?: boolean;
  }
  
  export interface CommentFormData {
    content: string;
    postId: string;
    parentCommentId?: string;
  }
  
  export interface LikeResponse {
    success: boolean;
    action: "liked" | "un-liked";
  }