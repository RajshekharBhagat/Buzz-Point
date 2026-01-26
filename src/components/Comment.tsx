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

  const indentStyle = depth > 0 ? { marginLeft: `${Math.min(depth * 24, 96)}px` } : {};

  return (
    <div
      className="comment bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-lg hover:border-gray-200 transition-all duration-200"
      style={indentStyle}
    >
      {/* Comment Header */}
      <div className="flex items-center gap-3 mb-3">
        <UserAvatar
          user={comment.author}
          className="w-8 h-8 ring-2 ring-gray-100"
        />
        <div className="flex items-center gap-2 text-sm">
          <Link
            href={`/u/${comment.author.username}`}
            className="font-semibold text-gray-900 hover:text-blue-600 transition-colors"
          >
            {comment.author.name || comment.author.username}
          </Link>
          <span className="text-gray-400">•</span>
          <span className="text-gray-500">{formatTimeToNow(new Date(comment.createdAt))}</span>
        </div>
      </div>

      {/* Comment Content */}
      <div className="text-gray-800 mb-4 leading-relaxed whitespace-pre-wrap pl-11">
        {comment.content}
      </div>

      {/* Comment Actions */}
      <div className="flex items-center justify-between pl-11">
        <div className="flex items-center gap-6">
          {/* Like Button */}
          <button
            onClick={handleLike}
            disabled={isPending || !session}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all duration-200 ${
              isLiked
                ? "text-red-600 bg-red-50 hover:bg-red-100"
                : "text-gray-500 hover:text-red-600 hover:bg-red-50"
            } ${!session ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
            <span className="text-sm font-medium">{comment.likeCount + (isLiked ? 1 : 0)}</span>
          </button>

          {/* Reply Button */}
          {session && (
            <button
              onClick={onReply}
              className="flex items-center gap-2 px-3 py-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all duration-200"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="text-sm font-medium">Reply</span>
            </button>
          )}

          {/* Toggle Replies Button */}
          {comment.replyCount > 0 && (
            <button
              onClick={onToggleReplies}
              className="flex items-center gap-2 px-3 py-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all duration-200"
            >
              <span className="text-sm font-medium">
                {showReplies ? "Collapse" : `Show ${comment.replyCount} replies`}
              </span>
            </button>
          )}
        </div>

        {/* More Options */}
        <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-full transition-colors">
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default Comment;