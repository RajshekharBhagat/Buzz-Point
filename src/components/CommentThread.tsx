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
    <div className="comment-thread relative">
      {/* Vertical tree line for nested comments */}
      {depth > 0 && (
        <div
          className="absolute w-px bg-primary/30"
          style={{
            left: `${Math.min((depth - 1) * 16, 64) + 8}px`,
            top: 0,
            bottom: '1rem',
            zIndex: 1
          }}
        />
      )}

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
        <div className="mt-2 relative" style={{ marginLeft: `${Math.min((depth + 1) * 16, 80) + 8}px` }}>
          {/* Horizontal connector */}
          <div
            className="absolute w-4 h-px bg-primary/30 top-2"
            style={{ left: '-16px', zIndex: 1 }}
          />
          <div className="bg-muted/30 rounded-lg p-3 border border-border">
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
        <div className="mt-2 space-y-1">
          {comment.replies.map((reply, index) => (
            <div key={reply._id} className="relative">
              {/* Vertical line connecting replies */}
              {index < comment.replies!.length - 1 && (
                <div
                  className="absolute w-px bg-primary/30"
                  style={{
                    left: `${Math.min(depth * 16, 64) + 8}px`,
                    top: '2rem',
                    bottom: '-0.5rem',
                    zIndex: 1
                  }}
                />
              )}
              {/* Horizontal connector */}
              <div
                className="absolute w-4 h-px bg-primary/30"
                style={{
                  left: `${Math.min(depth * 16, 64) + 8}px`,
                  top: '2rem',
                  zIndex: 1
                }}
              />
              <CommentThread
                comment={reply}
                session={session}
                postId={postId}
                depth={depth + 1}
              />
            </div>
          ))}

          {/* Load More Replies Button */}
          {comment.isCollapsed && comment.replyCount > comment.replies.length && (
            <div className="text-center py-2 relative" style={{ marginLeft: `${Math.min((depth + 1) * 16, 80) + 8}px` }}>
              {/* Horizontal connector */}
              <div
                className="absolute w-4 h-px bg-primary/30 top-2"
                style={{ left: '-16px', zIndex: 1 }}
              />
              <button className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-primary bg-primary/5 hover:bg-primary/10 rounded-full transition-colors">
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