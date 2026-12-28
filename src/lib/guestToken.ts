import { createHmac, randomInt, timingSafeEqual } from "crypto";

type Guest = { id: string; name: string };

const FIRST = [
  "Amber", "Brave", "Bright", "Calm", "Clever", "Cosy", "Curious", "Dusty", "Early", "Fuzzy", "Gentle", "Golden",
  "Happy", "Humming", "Jolly", "Kind", "Lively", "Lucky", "Mellow", "Merry", "Nimble", "Quiet", "Sunny", "Swift",
];
const SECOND = [
  "Acorn", "Aster", "Bramble", "Clover", "Comet", "Daisy", "Fern", "Finch", "Harbour", "Hazel", "Heather", "Juniper",
  "Lantern", "Maple", "Meadow", "Moss", "Otter", "Pebble", "Poppy", "River", "Sparrow", "Thistle", "Willow", "Wren",
];

const pick = (words: string[]) => words[randomInt(words.length)];
export const guestName = () => `${pick(FIRST)} ${pick(SECOND)}`;

// "guest:" keeps these signatures separate from anything else signed with the same secret
const sign = (text: string, secret: string) =>
  createHmac("sha256", secret).update(`guest:${text}`).digest("base64url");

export function signGuest({ id, name }: Guest, secret: string) {
  const text = `${id}.${name.replace(" ", "-")}`;
  return `${text}.${sign(text, secret)}`;
}

/** Returns null unless this server signed exactly this text. */
export function readGuest(token: string | undefined, secret: string): Guest | null {
  const match = token?.match(/^([a-f\d]{24})\.([A-Za-z]+-[A-Za-z]+)\.([\w-]{43})$/);
  if (!match) return null;
  const [, id, name, signature] = match;
  const expected = Buffer.from(sign(`${id}.${name}`, secret));
  if (!timingSafeEqual(Buffer.from(signature), expected)) return null;
  return { id, name: name.replace("-", " ") };
}
