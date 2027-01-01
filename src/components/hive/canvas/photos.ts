import { thumbnail } from "@/lib/uploads";

const MOST = 200;
const photos = new Map<string, HTMLImageElement>();

/** An uploaded picture, or null until it has arrived. `onReady` is called once, when it can be drawn. */
export function photo(url: string, onReady: () => void): HTMLImageElement | null {
  let image = photos.get(url);
  if (!image) {
    if (photos.size >= MOST) photos.clear();
    image = new Image();
    image.addEventListener("load", onReady, { once: true });
    image.src = thumbnail(url);
    photos.set(url, image);
  }
  return image.complete && image.naturalWidth ? image : null;
}

/** Fills a square with the middle of the picture. */
export function drawPhoto(g: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, size: number) {
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  const left = (image.naturalWidth - side) / 2;
  const top = (image.naturalHeight - side) / 2;
  const smoothing = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = true;
  g.drawImage(image, left, top, side, side, x, y, size, size);
  g.imageSmoothingEnabled = smoothing;
}
