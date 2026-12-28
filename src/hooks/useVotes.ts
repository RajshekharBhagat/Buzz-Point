import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useEffect, useState } from "react";
import type { ApiResponse } from "../../types/ApiResponse";
import type { VoteState, VoteType } from "../../types/vote";
import { updateCachedPosts } from "./use-post";
import { useToast } from "./use-toast";

/** What the counts will be after this click: the same rules as /api/vote. */
export function nextVotes(now: VoteState, type: VoteType): VoteState {
  const next = { ...now, userVote: now.userVote === type ? null : type };
  if (now.userVote === "upVote") next.upVotes--;
  if (now.userVote === "downVote") next.downVotes--;
  if (next.userVote === "upVote") next.upVotes++;
  if (next.userVote === "downVote") next.downVotes++;
  return next;
}

export function useVote(postId: string, { upVotes, downVotes, userVote }: VoteState) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [votes, setVotes] = useState<VoteState>({ upVotes, downVotes, userVote });

  useEffect(() => setVotes({ upVotes, downVotes, userVote }), [upVotes, downVotes, userVote]);

  const { mutate, isPending } = useMutation({
    mutationFn: async (voteType: VoteType) => {
      const { data } = await axios.patch<ApiResponse<VoteState>>("/api/vote", { postId, voteType });
      return data.data as VoteState;
    },
    onMutate: (voteType) => {
      setVotes((now) => nextVotes(now, voteType));
      return votes;
    },
    onSuccess: (saved) => {
      setVotes(saved);
      // the same post may be in several feeds
      updateCachedPosts(queryClient, (post) => (post._id === postId ? { ...post, ...saved } : post));
    },
    onError: (_error, _voteType, before) => {
      if (before) setVotes(before);
      toast({ title: "Your vote wasn't saved", description: "Please try again.", variant: "destructive" });
    },
  });

  return { votes, vote: mutate, isPending };
}
