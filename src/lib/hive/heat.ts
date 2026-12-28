/**
 * How hot a post is.
 *
 * Every vote and reply adds heat, and all heat halves every 2.5 hours. Because
 * everything cools at the same rate, the order of posts never changes just
 * because time passes. So a post stores one number, its hot key:
 *
 *     hotKey = log2(heat at time t) + t / HALF_LIFE
 *
 * which is the same for every t. It only changes when something happens to the
 * post, and a database index can sort by it.
 */
export const HALF_LIFE_MS = 2.5 * 60 * 60 * 1000;

export const WEIGHT = { post: 4, reply: 2, vote: 1.1, move: 0.35 } as const;

/** The hot key of a single event, as if nothing else had happened. */
export const eventKey = (weight: number, at: number) => Math.log2(weight) + at / HALF_LIFE_MS;

/** Adds an event. The order in which events are added does not matter. */
export function addHeat(hotKey: number | null, weight: number, at: number) {
  const key = eventKey(weight, at);
  if (hotKey === null) return key;
  const top = Math.max(hotKey, key); // keeps the powers small enough to be exact
  return top + Math.log2(2 ** (hotKey - top) + 2 ** (key - top));
}

/** Takes back an event that was added earlier, for example a withdrawn vote. */
export function removeHeat(hotKey: number, weight: number, at: number) {
  const share = 2 ** (eventKey(weight, at) - hotKey);
  return hotKey + Math.log2(Math.max(1 - share, 1e-9));
}

export const heatAt = (hotKey: number, now: number) => 2 ** (hotKey - now / HALF_LIFE_MS);

/** 0 (cold) to 1 (hot), for colour and size. `scale` is the heat that counts as warm in this hive. */
export const warmth = (hotKey: number, now: number, scale = 6.5) =>
  1 - Math.exp(-heatAt(hotKey, now) / scale);
