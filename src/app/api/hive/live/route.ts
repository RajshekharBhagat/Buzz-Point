import { getAuthSession } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";
import { getMessages, isMember, touchPresence } from "@/lib/live";
import { objectId } from "@/lib/validators/id";
import { z } from "zod";
import type { LiveUpdate } from "../../../../../types/live";

const schema = z.object({
  hiveId: objectId,
  chat: z.boolean().default(false),
  since: z.string().datetime().optional(),
});

// "I'm here. What's new?" An open page asks this every few seconds.
export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session?.user?.id) {
    return Response.json({ success: false, message: "Unauthorized Request" }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ success: false, message: "Invalid Input" }, { status: 422 });
  }
  const { hiveId, chat, since } = parsed.data;
  try {
    await dbConnect();
    if (!(await isMember(session.user.id, hiveId))) {
      return Response.json({ success: false, message: "Join this hive to take part." }, { status: 403 });
    }
    const [online, messages] = await Promise.all([
      touchPresence(session.user.id, hiveId),
      chat ? getMessages(hiveId, since ? new Date(since) : undefined) : [],
    ]);
    const data: LiveUpdate = { online, messages };
    return Response.json({ success: true, data });
  } catch (error) {
    console.error("Failed to load live update: ", error);
    return Response.json({ success: false, message: "Something went wrong." }, { status: 500 });
  }
}
