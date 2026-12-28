export type VoteType = "upVote" | "downVote";

export type VoteState = {
  upVotes: number;
  downVotes: number;
  userVote: VoteType | null;
};
