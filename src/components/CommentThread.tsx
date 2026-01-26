"use client";

import { Session } from "next-auth";
import { useState } from "react";
import { NestedComment } from "../../types/comment";
import Comment from "./Comment";
import CommentForm from "./CommentForm";

interface CommentThreadProps {
  comment: NestedComment;
  session: Session | null;
  postId: string;
  depth: number;
}

const CommentThread = ({ comment, session, postId, depth }: CommentThreadProps) => {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [showReplies, setShowReplies] = useState(true);

  const handleReplySuccess = () => {
    setShowReplyForm(false);
    // Could trigger a refetch here
  };

  return (
    <div className="comment-thread">
      <Comment
        comment={comment}
        session={session}
        depth={depth}
        onReply={() => setShowReplyForm(!showReplyForm)}
        onToggleReplies={() => setShowReplies(!showReplies)}
        showReplies={showReplies}
      />

      {/* Reply Form */}
      {showReplyForm && session && (
        <div className="mt-4" style={{ marginLeft: `${Math.min((depth + 1) * 24, 96)}px` }}>
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
            <CommentForm
              postId={postId}
              parentCommentId={comment._id}
              session={session}
              onSuccess={handleReplySuccess}
              onCancel={() => setShowReplyForm(false)}
              placeholder={`Reply to u/${comment.author.username}...`}
            />
          </div>
        </div>
      )}

      {/* Nested Replies */}
      {showReplies && comment.replies && comment.replies.length > 0 && (
        <div className="mt-6 space-y-4">
          {comment.replies.map((reply) => (
            <CommentThread
              key={reply._id}
              comment={reply}
              session={session}
              postId={postId}
              depth={depth + 1}
            />
          ))}

          {/* Load More Replies Button */}
          {comment.isCollapsed && comment.replyCount > comment.replies.length && (
            <div className="text-center py-4">
              <button className="inline-flex items-center px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors">
                Load {comment.replyCount - comment.replies.length} more replies
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CommentThread;