import { getAuthSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import { logEvent } from "@/lib/hive/activity";
import { isMember, withAuthors } from "@/lib/live";
import { objectId } from "@/lib/validators/id";
import MessageModel from "@/models/Message.model";
import { z } from "zod";

const schema = z.object({
  hiveId: objectId,
  content: z.string().trim().min(1).max(1000),
});

const LIMIT = 8;
const WINDOW_MS = 10_000;

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return Response.json({ success: false, message: "Unauthorized Request" }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ success: false, message: "Messages must be 1 to 1000 characters." }, { status: 422 });
  }
  const { hiveId, content } = parsed.data;
  const userId = session.user.id;
  try {
    await dbConnect();
    if (!(await isMember(userId, hiveId))) {
      return Response.json({ success: false, message: "Join this hive to chat." }, { status: 403 });
    }
    // counted in the database, because every request may reach a different server
    const recent = await MessageModel.countDocuments({
      hive: hiveId,
      user: userId,
      createdAt: { $gt: new Date(Date.now() - WINDOW_MS) },
    });
    if (recent >= LIMIT) {
      return Response.json(
        { success: false, message: "You're sending messages too quickly. Wait a few seconds." },
        { status: 429 }
      );
    }
    const saved = await MessageModel.create({ hive: hiveId, user: userId, content });
    await logEvent({ hive: hiveId, kind: "chat", actor: userId, at: saved.createdAt });
    const [data] = await withAuthors([saved.toObject()]);
    return Response.json({ success: true, data }, { status: 201 });
  } catch (error) {
    console.error("Failed to send message: ", error);
    return Response.json({ success: false, message: "Your message wasn't sent. Please try again." }, { status: 500 });
  }
}
