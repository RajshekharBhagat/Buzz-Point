"use client";

import { Session } from "next-auth";
import CommentForm from "./CommentForm";
import { Loader2, MessageSquare } from "lucide-react";
import CommentThread from "./CommentThread";
import { useComments } from "../hooks/useComments";
import { NestedComment } from "../../types/comment";

interface CommentSectionProps {
  postId: string;
  session: Session | null;
  showHeader?: boolean;
  showCommentForm?: boolean;
}

const CommentSection = ({ postId, session, showHeader = true, showCommentForm = true }: CommentSectionProps) => {
  const {
    data: comments,
    isLoading,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useComments(postId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-6 text-destructive">
        Failed to load comments
      </div>
    );
  }

  return (
    <div className={showHeader ? "mt-8 border-t border-gray-200 pt-8" : "space-y-4"}>
      {/* Comments Header */}
      {showHeader && (
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">
            Comments ({comments?.pages.flat().reduce((acc, page) => acc + page.data.length, 0) || 0})
          </h3>
        </div>
      )}

      {/* Comment Form */}
      {session && showCommentForm && (
        <div className="mb-6 p-4 bg-muted/30 rounded-lg border border-border">
          <CommentForm postId={postId} session={session} />
        </div>
      )}

      {/* Comments */}
      <div className="space-y-6">
        {comments?.pages.map((page, pageIndex) => (
          <div key={pageIndex} className="space-y-6">
            {page.data.map((comment: NestedComment) => (
              <CommentThread
                key={comment._id}
                comment={comment}
                session={session}
                postId={postId}
                depth={0}
              />
            ))}
          </div>
        ))}
      </div>

      {/* No Comments Message */}
      {comments && comments.pages.flat().every(page => page.data.length === 0) && !isLoading && (
        <div className="text-center py-8 text-muted-foreground">
          <MessageSquare className="w-10 h-10 mx-auto mb-3 text-muted-foreground/50" />
          <p className="text-base font-medium">No comments yet</p>
          <p className="text-sm">Be the first to share your thoughts!</p>
        </div>
      )}

      {/* Load More Button */}
      {hasNextPage && (
        <div className="text-center py-4">
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-primary bg-primary/5 hover:bg-primary/10 rounded-full transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isFetchingNextPage ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : null}
            Load More Comments
          </button>
        </div>
      )}
    </div>
  );
};

export default CommentSection;