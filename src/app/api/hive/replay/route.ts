import dbConnect from "@/lib/dbConnect";
import { loadReplay } from "@/lib/hive/loadReplay";
import { isId } from "@/lib/validators/id";
import HiveModel from "@/models/Hives.model";

// Everyone gets the same answer, so Vercel may keep it for a minute.
const CACHE = "public, max-age=30, s-maxage=60, stale-while-revalidate=300";

export async function GET(req: Request) {
  const hiveId = new URL(req.url).searchParams.get("hiveId");
  if (!isId(hiveId)) {
    return Response.json({ success: false, message: "Invalid Input" }, { status: 422 });
  }
  try {
    await dbConnect();
    if (!(await HiveModel.exists({ _id: hiveId }))) {
      return Response.json({ success: false, message: "Hive not found." }, { status: 404 });
    }
    const data = await loadReplay(hiveId);
    return Response.json({ success: true, data }, { headers: { "Cache-Control": CACHE } });
  } catch (error) {
    console.error("Failed to load replay: ", error);
    return Response.json({ success: false, message: "Something went wrong." }, { status: 500 });
  }
}
