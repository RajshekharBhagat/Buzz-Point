import sharp from "sharp";

/** An SVG is a document, not a picture, so it is not on this list. */
const KINDS = new Set(["jpeg", "png", "webp", "gif", "heif"]);

/** A small square from the middle of a picture. Of an animation only the first frame, which makes megabytes a few kilobytes. */
export async function shrinkPicture(bytes: Uint8Array): Promise<Buffer | null> {
  const picture = sharp(bytes, { limitInputPixels: 50_000_000 });
  const { format } = await picture.metadata();
  if (!format || !KINDS.has(format)) return null;
  return picture.rotate().resize(256, 256).webp({ quality: 75 }).toBuffer();
}
