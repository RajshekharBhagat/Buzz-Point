"use client";
import { useVote } from "@/hooks/useVotes";
import { plural } from "@/lib/hive/words";
import { cn } from "@/lib/utils";
import type { VoteState } from "../../types/vote";
import VoteButton from "./VoteButton";

interface PostVoteProps extends VoteState {
  postId: string;
  title: string;
  /** beside a row in a list, or in a line under a post */
  layout?: "column" | "line";
}

const PostVote = ({ postId, title, layout = "column", ...initial }: PostVoteProps) => {
  const { votes, vote, isPending } = useVote(postId, initial);
  const down = votes.userVote === "downVote";
  const score = votes.upVotes - votes.downVotes;

  return (
    <div role="group" aria-label="Votes" className={cn("flex items-center", layout === "column" ? "flex-col" : "gap-1")}>
      <VoteButton
        label={`Upvote “${title}”, ${plural(score, "vote")}`}
        count={score}
        isOn={votes.userVote === "upVote"}
        disabled={isPending}
        onClick={() => vote("upVote")}
      />
      <button
        type="button"
        onClick={() => vote("downVote")}
        disabled={isPending}
        aria-label={`Downvote “${title}”`}
        aria-pressed={down}
        className="grid h-11 w-12 shrink-0 place-items-center rounded-md hover:bg-tint focus-visible:-outline-offset-2"
      >
        <svg viewBox="0 0 20 14" aria-hidden className="w-4">
          <path d="M10 12 18 2H2z" fill={down ? "hsl(var(--ink))" : "none"} stroke="hsl(var(--ink))" strokeWidth={2} />
        </svg>
      </button>
    </div>
  );
};

export default PostVote;
