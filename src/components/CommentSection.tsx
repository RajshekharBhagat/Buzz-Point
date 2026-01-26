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
}

const CommentSection = ({ postId, session }: CommentSectionProps) => {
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
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8 text-red-500">
        Failed to load comments
      </div>
    );
  }

  return (
    <div className="mt-8 border-t border-gray-200 pt-8">
      {/* Comments Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">
          Comments ({comments?.pages.flat().reduce((acc, page) => acc + page.data.length, 0) || 0})
        </h3>
      </div>

      {/* Comment Form */}
      {session && (
        <div className="mb-8 p-4 bg-gray-50 rounded-lg border border-gray-200">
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
        <div className="text-center py-12 text-gray-500">
          <MessageSquare className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p className="text-lg font-medium">No comments yet</p>
          <p className="text-sm">Be the first to share your thoughts!</p>
        </div>
      )}

      {/* Load More Button */}
      {hasNextPage && (
        <div className="text-center py-6">
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="inline-flex items-center px-6 py-3 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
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