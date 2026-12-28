
import { z } from "zod";
import { objectId } from "@/lib/validators/id";

export const createCommentSchema = z.object({
  content: z.string().trim().min(1).max(1000),
  postId: objectId,
  parentCommentId: objectId.optional(),
});

export const getCommentSchema = z.object({
  postId: objectId,
  page: z.string().transform((val) => Math.max(parseInt(val) || 1, 1)),
  limit: z.string().transform((val) => Math.min(Math.max(parseInt(val) || 10, 1), 50)),
});
