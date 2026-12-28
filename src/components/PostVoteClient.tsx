"use client";
import { useVote } from "@/hooks/useVotes";
import { useCustomToast } from "@/hooks/use-custom-toast";
import { cn } from "@/lib/utils";
import { ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import { Session } from "next-auth";
import type { VoteState, VoteType } from "../../types/vote";

interface PostVoteClientProps extends VoteState {
  postId: string;
  session?: Session | null;
}

const PostVoteClient = ({ postId, session, ...initial }: PostVoteClientProps) => {
  const { loginToast } = useCustomToast();
  const { votes, vote, isPending } = useVote(postId, initial);

  const handleVote = (type: VoteType) => {
    if (!session) {
      loginToast();
      return;
    }
    vote(type);
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => handleVote("upVote")}
        disabled={isPending}
        aria-label={`Upvote, ${votes.upVotes}`}
        aria-pressed={votes.userVote === "upVote"}
        className={cn(
          "flex items-center gap-1 text-xs",
          votes.userVote === "upVote" ? "text-primary" : "text-muted-foreground"
        )}
      >
        <ThumbsUpIcon className="size-6 md:size-5" />
        {votes.upVotes}
      </button>
      <button
        type="button"
        onClick={() => handleVote("downVote")}
        disabled={isPending}
        aria-label={`Downvote, ${votes.downVotes}`}
        aria-pressed={votes.userVote === "downVote"}
        className={cn(
          "flex items-center gap-1 text-xs",
          votes.userVote === "downVote" ? "text-destructive" : "text-muted-foreground"
        )}
      >
        <ThumbsDownIcon className="size-6 md:size-5" />
        {votes.downVotes}
      </button>
    </div>
  );
};

export default PostVoteClient;
