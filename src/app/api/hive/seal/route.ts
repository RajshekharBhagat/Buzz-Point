import dbConnect from "@/lib/dbConnect";
import { getViewer } from "@/lib/guest";
import { logEvent } from "@/lib/hive/activity";
import { sealedContent, sealId } from "@/lib/hive/seal";
import { isMember, withAuthors } from "@/lib/live";
import { readJson } from "@/lib/readJson";
import { objectId } from "@/lib/validators/id";
import { PostValidator } from "@/lib/validators/post";
import MessageModel, { Message } from "@/models/Message.model";
import PostModel from "@/models/Post.model";
import { z } from "zod";
import type { SealResult } from "../../../../../types/hive-map";

const schema = z.object({
  hiveId: objectId.toLowerCase(),
  title: z.string().trim().pipe(PostValidator.shape.title),
  messageIds: z
    .array(objectId.toLowerCase())
    .transform((ids) => [...new Set(ids)])
    .pipe(z.array(z.string()).min(1).max(20)),
});

const refuse = (status: number, message: string) => Response.json({ success: false, message }, { status });

/** Turns chat messages into a post that credits everyone quoted. */
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer || viewer.guest) return refuse(401, "Sign in to make a post.");
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return refuse(422, "Choose 1 to 20 messages and a title of 3 to 128 characters.");
  const { hiveId, title, messageIds } = parsed.data;
  try {
    await dbConnect();
    if (!(await isMember(viewer.id, hiveId))) return refuse(403, "Join this hive to make a post.");
    const messages = await MessageModel.find({ _id: { $in: messageIds }, hive: hiveId })
      .sort({ createdAt: 1, _id: 1 })
      .lean<Message[]>();
    if (messages.length !== messageIds.length) return refuse(422, "Some of these messages are not in this hive.");

    const quotes = (await withAuthors(messages)).map(({ content, author }) => ({
      text: content,
      author: author.username ?? author.name ?? "former member",
    }));
    const data: SealResult = { postId: sealId(viewer.id, hiveId, title, messageIds) };
    try {
      const post = await PostModel.create({
        _id: data.postId,
        title,
        content: sealedContent(quotes, Date.now()),
        author: viewer.id,
        hive: hiveId,
      });
      await logEvent({ hive: hiveId, kind: "post", actor: viewer.id, post: post._id, at: post.createdAt });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      return Response.json({ success: true, data }); // the button was pressed twice
    }
    return Response.json({ success: true, data }, { status: 201 });
  } catch (error) {
    console.error("Failed to seal messages: ", error);
    return refuse(500, "Something went wrong. Please try again.");
  }
}
