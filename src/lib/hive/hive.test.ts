import { describe, expect, it } from "vitest";
import { assignCells } from "./cells";
import { addHeat, HALF_LIFE_MS, heatAt, removeHeat, warmth, WEIGHT } from "./heat";

const NOW = Date.UTC(2026, 11, 28);
const HOUR = 3_600_000;

// a small repeatable random source
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe("heat", () => {
  it("halves after one half-life", () => {
    const key = addHeat(null, WEIGHT.post, NOW);
    expect(heatAt(key, NOW)).toBeCloseTo(4, 6);
    expect(heatAt(key, NOW + HALF_LIFE_MS)).toBeCloseTo(2, 6);
  });

  it("equals adding up every event's own cooled heat, in any order", () => {
    const r = random(1);
    const events = Array.from({ length: 300 }, () => ({ w: 0.35 + r() * 4, at: NOW - r() * 72 * HOUR }));
    const expected = events.reduce((sum, e) => sum + e.w * 2 ** ((e.at - NOW) / HALF_LIFE_MS), 0);
    const total = (list: typeof events) => heatAt(list.reduce<number | null>((k, e) => addHeat(k, e.w, e.at), null)!, NOW);
    expect(total(events)).toBeCloseTo(expected, 5);
    expect(total([...events].reverse())).toBeCloseTo(expected, 5);
  });

  it("keeps the order of posts as time passes", () => {
    const a = addHeat(null, 4, NOW - 5 * HOUR);
    const b = addHeat(null, 2, NOW - HOUR);
    for (const later of [0, 10, 100]) {
      expect(heatAt(b, NOW + later * HOUR) > heatAt(a, NOW + later * HOUR)).toBe(b > a);
    }
  });

  it("goes back exactly when a vote is withdrawn, however often", () => {
    const start = addHeat(null, WEIGHT.post, NOW - 3 * HOUR);
    let key = start;
    for (let i = 0; i < 200; i++) key = removeHeat(addHeat(key, WEIGHT.vote, NOW + i), WEIGHT.vote, NOW + i);
    expect(key).toBeCloseTo(start, 6);
  });

  it("survives very old posts and stays between 0 and 1", () => {
    const old = addHeat(null, WEIGHT.post, NOW - 3 * 365 * 24 * HOUR);
    expect(warmth(old, NOW)).toBe(0);
    expect(heatAt(addHeat(old, WEIGHT.vote, NOW), NOW)).toBeCloseTo(WEIGHT.vote, 5);
    expect(warmth(addHeat(null, 1e6, NOW), NOW)).toBeLessThanOrEqual(1);
  });
});

describe("cells", () => {
  const ids = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `p${i + from}`);

  it("fills the map with the hottest posts, hottest in the middle", () => {
    expect(assignCells([], ids(100), { limit: 40 })).toEqual(ids(40));
  });

  it("keeps posts where they are when the order shuffles a little", () => {
    const before = assignCells([], ids(100), { limit: 40 });
    const swapped = [...ids(38), "p41", "p40", "p39", "p38", ...ids(58, 42)];
    expect(assignCells(before, swapped, { limit: 40 })).toEqual(before);
  });

  it("lets a new top post in, and only one post leaves", () => {
    const before = assignCells([], ids(100), { limit: 40 });
    const after = assignCells(before, ["new", ...ids(100)], { limit: 40 });
    expect(after).toContain("new");
    expect(after.filter((id, i) => id !== before[i])).toEqual(["new"]);
  });

  it("always shows the post being read, and never the same post twice", () => {
    const r = random(9);
    let cells: (string | null)[] = [];
    for (let i = 0; i < 200; i++) {
      const ranked = ids(120).sort(() => r() - 0.5);
      const reading = `p${Math.floor(r() * 120)}`;
      cells = assignCells(cells, ranked, { limit: 40, keep: [reading] });
      const shown = cells.filter(Boolean);
      expect(shown).toContain(reading);
      expect(new Set(shown).size).toBe(shown.length);
      expect(shown.length).toBe(40);
      for (const id of ranked.slice(0, 5)) expect(shown).toContain(id);
    }
  });
});
