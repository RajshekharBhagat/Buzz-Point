import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { shrinkPicture } from "./shrinkPicture";

const plain = (colour: string, width = 600, height = 300) => sharp({ create: { width, height, channels: 3, background: colour } });

describe("small pictures", () => {
  it("keeps only the first frame of an animation", async () => {
    // one pixel, red in the first frame and blue in the second
    const frame = (pixel: string) => `2c0000000001000100000202${pixel}0100`;
    const gif = Buffer.from(`47494638396101000100800000ff00000000ff${frame("44")}${frame("4c")}3b`, "hex");
    expect((await sharp(gif).metadata()).pages).toBe(2);
    const small = (await shrinkPicture(gif))!;
    const { format, width, height, pages } = await sharp(small).metadata();
    expect([format, width, height, pages ?? 1]).toEqual(["webp", 256, 256, 1]);
    const [r, , b] = (await sharp(small).stats()).channels;
    expect(r.mean).toBeGreaterThan(200);
    expect(b.mean).toBeLessThan(50);
  });

  it("makes a wide photo square", async () => {
    const { width, height } = await sharp((await shrinkPicture(await plain("#00ff00").jpeg().toBuffer()))!).metadata();
    expect([width, height]).toEqual([256, 256]);
  });

  it("refuses what is not a picture", async () => {
    expect(await shrinkPicture(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'))).toBeNull();
    await expect(shrinkPicture(Buffer.from("hello"))).rejects.toThrow();
  });
});
