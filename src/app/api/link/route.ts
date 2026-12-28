import { getAuthSession } from "@/lib/auth";
import { getLinkPreview } from "@/lib/linkPreview";

// The editor's link tool expects { success: 1 | 0, meta }.
export async function GET(req: Request) {
  const session = await getAuthSession();
  if (!session?.user) {
    return Response.json({ success: 0, message: "Unauthorized Request" }, { status: 401 });
  }
  const href = new URL(req.url).searchParams.get("url");
  if (!href) {
    return Response.json({ success: 0, message: "No Url provided." }, { status: 400 });
  }
  try {
    return Response.json({ success: 1, meta: await getLinkPreview(href) });
  } catch (error) {
    console.error("Failed to fetch link preview: ", error instanceof Error ? error.message : error);
    return Response.json({ success: 0, message: "Failed to fetch metadata" }, { status: 422 });
  }
}
