import { shrinkPicture } from "@/lib/shrinkPicture";
import { uploadKey } from "@/lib/uploads";

const MOST_BYTES = 16 * 1024 * 1024;
const YEAR = 365 * 24 * 60 * 60;
const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } });

/** A small copy of an uploaded picture, for the cells of the map. Only for our own upload addresses. */
export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("url");
  if (!url || !uploadKey(url)) return new Response(null, { status: 400 });
  try {
    const upload = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!upload.ok || Number(upload.headers.get("content-length") ?? Infinity) > MOST_BYTES) {
      await upload.body?.cancel();
      return missing();
    }
    const small = await shrinkPicture(new Uint8Array(await upload.arrayBuffer()));
    if (!small) return missing();
    // an uploaded file never changes, so browsers and the host's cache may keep it
    return new Response(new Uint8Array(small), {
      headers: { "Content-Type": "image/webp", "Cache-Control": `public, max-age=${YEAR}, s-maxage=${YEAR}, immutable` },
    });
  } catch (error) {
    console.error("Failed to shrink a picture: ", error);
    return missing();
  }
}
