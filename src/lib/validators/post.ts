import { z } from "zod";
import { objectId } from "./id";

export const PostValidator = z.object({
  title: z
    .string()
    .min(3, { message: "Title must be at least 3 characters" })
    .max(128, { message: "Title must be at most 128 characters" }),
  hiveId: objectId,
  content: z.any(),
});

export const PostVoteValidator = z.object({
  postId: objectId,
  voteType: z.enum(['upVote','downVote']),
});

export const PostCommentValidator = z.object({
  commentId: z.string(),
  comment: z.string(),
})

export type PostCommentRequestType = z.infer<typeof PostCommentValidator>;
export type PostVoteRequestType = z.infer<typeof PostVoteValidator>;
export type PostCreationRequestType = z.infer<typeof PostValidator>;
