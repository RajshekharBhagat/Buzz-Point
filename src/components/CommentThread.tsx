"use client";
import { useState } from "react";
import { NestedComment } from "../../types/comment";
import Comment from "./Comment";
import CommentForm from "./CommentForm";

interface CommentThreadProps {
  comment: NestedComment;
  signedIn: boolean;
}

const CommentThread = ({ comment, signedIn }: CommentThreadProps) => {
  const [isReplying, setIsReplying] = useState(false);
  const [showReplies, setShowReplies] = useState(true);
  const hidden = comment.replyCount - comment.replies.length;

  return (
    <li>
      <Comment
        comment={comment}
        signedIn={signedIn}
        isReplying={isReplying}
        onReply={() => setIsReplying(!isReplying)}
        onToggleReplies={() => setShowReplies(!showReplies)}
        showReplies={showReplies}
      />
      {isReplying && (
        <div className="mb-3 mt-1 pl-3 sm:pl-10">
          <CommentForm
            postId={comment.post}
            parentCommentId={comment._id}
            label={`Reply to ${comment.author?.username ?? "this comment"}`}
            autoFocus
            onDone={() => setIsReplying(false)}
          />
        </div>
      )}
      {showReplies && comment.replies.length > 0 && (
        <ul className="ml-1.5 mt-1 grid grid-cols-1 gap-3 border-l-4 border-wax pl-3 sm:ml-3.5 sm:pl-4">
          {comment.replies.map((reply) => (
            <CommentThread key={reply._id} comment={reply} signedIn={signedIn} />
          ))}
        </ul>
      )}
      {showReplies && hidden > 0 && (
        <p className="ml-1.5 mt-2 border-l-4 border-wax pl-3 text-sm text-soft sm:ml-3.5 sm:pl-4">
          {hidden} older {hidden === 1 ? "reply is" : "replies are"} not shown
        </p>
      )}
    </li>
  );
};

export default CommentThread;
