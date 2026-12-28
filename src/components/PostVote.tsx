"use client";
import { useVote } from "@/hooks/useVotes";
import { heatColour } from "@/lib/hive/colour";
import { cn } from "@/lib/utils";
import type { VoteState } from "../../types/vote";
import Hex from "./Hex";

interface PostVoteProps extends VoteState {
  postId: string;
  title: string;
  /** 0 to 1: the colour of the cell */
  warmth: number;
  /** beside a row in a list, or in a line under a post */
  layout?: "column" | "line";
}

const button = "grid size-11 shrink-0 place-items-center rounded-lg disabled:cursor-wait";

const PostVote = ({ postId, title, warmth, layout = "column", ...initial }: PostVoteProps) => {
  const { votes, vote, isPending } = useVote(postId, initial);
  const up = votes.userVote === "upVote";
  const down = votes.userVote === "downVote";
  const score = votes.upVotes - votes.downVotes;

  return (
    <div role="group" aria-label="Votes" className={cn("flex items-center", layout === "column" ? "flex-col" : "gap-1")}>
      <button
        type="button"
        onClick={() => vote("upVote")}
        disabled={isPending}
        aria-label={`Upvote “${title}”`}
        aria-pressed={up}
        className={cn(button, "group h-12")}
      >
        <Hex colour={heatColour(warmth)} ring={up}>
          <svg viewBox="0 0 20 14" aria-hidden className="w-5 transition-transform group-hover:-translate-y-0.5">
            <path d="M10 1 19 13H1z" fill={warmth > 0.72 ? "#fff" : "hsl(var(--ink))"} />
          </svg>
        </Hex>
      </button>
      <span className={cn("min-w-8 text-center text-lg font-bold leading-7 tabular-nums", up && "text-hot")}>
        <span className="sr-only">Score </span>
        {score}
      </span>
      <button
        type="button"
        onClick={() => vote("downVote")}
        disabled={isPending}
        aria-label={`Downvote “${title}”`}
        aria-pressed={down}
        className={cn(button, "hover:bg-tint")}
      >
        <svg viewBox="0 0 20 14" aria-hidden className="w-4">
          <path d="M10 12 18 2H2z" fill={down ? "hsl(var(--ink))" : "none"} stroke="hsl(var(--ink))" strokeWidth={2} />
        </svg>
      </button>
    </div>
  );
};

export default PostVote;
