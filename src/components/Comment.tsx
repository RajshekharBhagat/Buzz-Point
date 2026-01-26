"use client";

import { Session } from "next-auth";
import { formatTimeToNow } from "@/lib/utils";
import { Heart, MessageSquare, MoreHorizontal } from "lucide-react";
import { useState } from "react";
import UserAvatar from "./UserAvatar";
import Link from "next/link";
import { NestedComment } from "../../types/comment";
import { useLikeComment } from "@/hooks/useComments";

interface CommentProps {
  comment: NestedComment;
  session: Session | null;
  depth: number;
  onReply: () => void;
  onToggleReplies: () => void;
  showReplies: boolean;
}

const Comment = ({
  comment,
  session,
  depth,
  onReply,
  onToggleReplies,
  showReplies,
}: CommentProps) => {
  const { mutate: toggleLike, isPending } = useLikeComment();
  const [isLiked, setIsLiked] = useState(!!comment.userLike);

  const handleLike = () => {
    toggleLike(
      { commentId: comment._id },
      {
        onSuccess: (data) => {
          setIsLiked(data.action === "liked");
        },
      }
    );
  };

  const indentStyle = depth > 0 ? { marginLeft: `${Math.min(depth * 16, 80) + 8}px` } : {};

  return (
    <div
      className="comment bg-card rounded-lg p-3 md:p-4 shadow-sm border border-border hover:shadow-md transition-all duration-200 relative"
      style={indentStyle}
    >
      {/* Comment Header */}
      <div className="flex items-center gap-2 mb-2">
        <UserAvatar
          user={comment.author}
          className="w-6 h-6 md:w-8 md:h-8 ring-1 ring-border"
        />
        <div className="flex items-center gap-1.5 text-xs md:text-sm">
          <Link
            href={`/u/${comment.author.username}`}
            className="font-semibold text-foreground hover:text-primary transition-colors"
          >
            u/{comment.author.username}
          </Link>
          <span className="text-muted-foreground">•</span>
          <span className="text-muted-foreground">{formatTimeToNow(new Date(comment.createdAt))}</span>
        </div>
      </div>

      {/* Comment Content */}
      <div className="text-foreground mb-3 leading-relaxed whitespace-pre-wrap text-sm md:text-base">
        {comment.content}
      </div>

      {/* Comment Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 md:gap-4">
          {/* Like Button */}
          <button
            onClick={handleLike}
            disabled={isPending || !session}
            className={`flex items-center gap-1 px-2 py-1 rounded-md transition-all duration-200 text-xs md:text-sm ${
              isLiked
                ? "text-destructive bg-destructive/5 hover:bg-destructive/10"
                : "text-muted-foreground hover:text-destructive hover:bg-destructive/5"
            } ${!session ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <Heart className={`w-3 h-3 md:w-4 md:h-4 ${isLiked ? "fill-current" : ""}`} />
            <span className="font-medium">{comment.likeCount + (isLiked ? 1 : 0)}</span>
          </button>

          {/* Reply Button */}
          {session && (
            <button
              onClick={onReply}
              className="flex items-center gap-1 px-2 py-1 text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-md transition-all duration-200 text-xs md:text-sm"
            >
              <MessageSquare className="w-3 h-3 md:w-4 md:h-4" />
              <span className="font-medium">Reply</span>
            </button>
          )}

          {/* Toggle Replies Button */}
          {comment.replyCount > 0 && (
            <button
              onClick={onToggleReplies}
              className="flex items-center gap-1 px-2 py-1 text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-md transition-all duration-200 text-xs md:text-sm"
            >
              <span className="font-medium">
                {showReplies ? "Collapse" : `Show ${comment.replyCount}`}
              </span>
            </button>
          )}
        </div>

        {/* More Options */}
        <button className="p-1 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors">
          <MoreHorizontal className="w-3 h-3 md:w-4 md:h-4" />
        </button>
      </div>
    </div>
  );
};

export default Comment;