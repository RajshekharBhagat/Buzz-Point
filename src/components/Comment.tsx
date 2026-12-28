"use client";
import { Heart } from "lucide-react";
import Link from "next/link";
import { useLikeComment } from "@/hooks/useComments";
import { userPath } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { NestedComment } from "../../types/comment";
import TimeAgo from "./TimeAgo";
import UserAvatar from "./UserAvatar";

interface CommentProps {
  comment: NestedComment;
  signedIn: boolean;
  isReplying: boolean;
  onReply: () => void;
  onToggleReplies: () => void;
  showReplies: boolean;
}

/** The API sends no replies below this level, so an answer there would vanish. */
const DEEPEST = 3;

const action = "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold enabled:hover:bg-muted";

const Comment = ({ comment, signedIn, isReplying, onReply, onToggleReplies, showReplies }: CommentProps) => {
  const { mutate: like, isPending } = useLikeComment(comment.post);
  const isLiked = !!comment.userLike;
  const author = comment.author?.username;

  return (
    <div className="flex gap-2.5">
      <UserAvatar user={comment.author} className="mt-0.5 h-9 w-8" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-[15px]">
          {author ? (
            <Link href={userPath(author)} className="font-bold hover:underline">
              {author}
            </Link>
          ) : (
            <span className="font-bold">Someone who left</span>
          )}
          <span className="text-sm text-soft">
            <TimeAgo date={comment.createdAt} />
          </span>
        </p>
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{comment.content}</p>
        <div className="-ml-2.5 flex flex-wrap">
          {signedIn ? (
            <button
              type="button"
              onClick={() => like({ commentId: comment._id, liked: !isLiked })}
              disabled={isPending}
              aria-pressed={isLiked}
              className={cn(action, isLiked && "text-hot")}
            >
              <Heart aria-hidden className={cn("size-4", isLiked && "fill-current")} />
              <span className="sr-only">Like this reply, </span>
              {comment.likeCount}
            </button>
          ) : (
            comment.likeCount > 0 && (
              <span className={cn(action, "text-soft")}>
                <Heart aria-hidden className="size-4" />
                {comment.likeCount}
                <span className="sr-only"> likes</span>
              </span>
            )
          )}
          {signedIn && comment.depth < DEEPEST && (
            <button type="button" onClick={onReply} aria-expanded={isReplying} className={action}>
              Reply
            </button>
          )}
          {comment.replies.length > 0 && (
            <button type="button" onClick={onToggleReplies} aria-expanded={showReplies} className={action}>
              {showReplies ? "Hide" : "Show"} {comment.replyCount} {comment.replyCount === 1 ? "reply" : "replies"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Comment;
