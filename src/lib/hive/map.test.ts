import { describe, expect, it } from "vitest";
import { Comb } from "../../components/hive/canvas/comb";
import { FLOWER, neighbour, patchCentres, spiral } from "../../components/hive/canvas/hex";
import { Swarm } from "../../components/hive/canvas/swarm";
import { liveMoment, newsBetween, rankPosts } from "./moment";
import { pictureOf } from "./picture";
import { madeUpView } from "./testing/view";

const NOW = Date.UTC(2026, 11, 28, 20);

describe("moments", () => {
  const view = madeUpView(NOW);
  const live = liveMoment(view);

  it("ranks by heat, age and score", () => {
    const value = { hot: "hotKey", new: "createdAt", top: "score" } as const;
    for (const sort of ["hot", "new", "top"] as const) {
      const row = rankPosts(live.posts, sort).map((id) => live.posts.get(id)![value[sort]]!);
      expect(row).toEqual([...row].sort((a, b) => b - a));
    }
  });

  it("notices new votes, replies and posts, but not posts that only climbed", () => {
    const [a, b, c, d] = view.posts;
    const next = {
      ...view,
      now: NOW + 5000,
      posts: [{ ...a, upVotes: a.upVotes + 1 }, { ...b, replyCount: b.replyCount + 1 }, c, d, { ...a, _id: "new", createdAt: new Date(NOW + 1000).toISOString() }],
    };
    const before = liveMoment({ ...view, posts: [a, b, c] });
    expect(newsBetween(before, liveMoment(next)).map((n) => n.post).sort()).toEqual([a._id, b._id, "new"].sort());
    expect(newsBetween(live, live)).toEqual([]);
  });
});

describe("map of the hives", () => {
  const live = liveMoment(madeUpView(NOW));
  const ids = live.hottest;
  const made = (patches: { hive: string; posts: string[] }[], comb = new Comb()) => {
    comb.arrange(false);
    comb.update(live, [], patches);
    return comb;
  };

  it("keeps the patches apart, with room for a name between them", () => {
    const cells = patchCentres(false, 19).flatMap((c, patch) => FLOWER.map((f) => ({ x: c.x + f.x, y: c.y + f.y, patch })));
    for (const a of cells) for (const b of cells) {
      if (a.patch < b.patch) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2.9);
    }
  });

  it("shows a hive's posts in its own patch, and a hive without posts too", () => {
    const comb = made([{ hive: "a", posts: ids.slice(0, 9) }, { hive: "empty", posts: [] }, { hive: "b", posts: ids.slice(9, 11) }]);
    expect(comb.shown()).toHaveLength(9);
    expect(comb.taken()).toHaveLength(21);
    expect(comb.patchAt(comb.place(ids[0])!)?.hive).toBe("a");
    expect(comb.patchAt(comb.place(ids[10])!)?.hive).toBe("b");
    expect(comb.patchAt(comb.patches()[1].at)?.hive).toBe("empty");
    expect(comb.patchAt({ x: 500, y: 0 })).toBeNull();
    expect(comb.patchAt({ x: 500, y: 0 }, true)).not.toBeNull();
  });

  it("leaves every hive where it is when their order changes or one goes", () => {
    const patches = ["a", "b", "c"].map((hive, i) => ({ hive, posts: [ids[i]] }));
    const comb = made(patches);
    const before = new Map(comb.patches().map((p) => [p.hive, p.at]));
    comb.update(live, [], [...patches].reverse());
    for (const p of comb.patches()) expect(p.at).toEqual(before.get(p.hive));
    comb.update(live, [], [patches[2], patches[0], { hive: "new", posts: [ids[5]] }]);
    const after = new Map(comb.patches().map((p) => [p.hive, p.at]));
    expect(after.get("c")).toEqual(before.get("c"));
    expect(after.get("new")).toEqual(before.get("b"));
    expect(comb.place(ids[1])).toBeNull();
  });
});

describe("map", () => {
  it("shows a picture only when the title names one, and never for a question", () => {
    expect(pictureOf("Harbour moon", "1")).toMatch(/^sea#\d$/);
    expect(pictureOf("Ghost got a hat", "1")).toMatch(/^ghosthat#/);
    expect(pictureOf("How do you draw the sea?", "1")).toBeNull();
    expect(pictureOf("Seasonal palettes", "1")).toBeNull();
  });

  it("moves to the cell next door, and can reach every cell", () => {
    const cells = spiral(false, 40).map((at, i) => ({ id: String(i), at }));
    const seen = new Set(["0"]);
    for (const id of seen) {
      for (const direction of ["left", "right", "up", "down"] as const) {
        const next = neighbour(cells, cells[Number(id)].at, direction);
        if (next) seen.add(next);
      }
    }
    expect(seen.size).toBe(40);
    const right = neighbour(cells, cells[0].at, "right")!;
    expect(neighbour(cells, cells[Number(right)].at, "left")).toBe("0");
    expect(neighbour(cells.slice(0, 1), cells[0].at, "up")).toBeNull();
  });

  it("draws a few bees per cell, counts everyone, and keeps you in sight", () => {
    const seats = new Map(Array.from({ length: 500 }, (_, i) => [`b${i}`, i % 2 ? "p" : "q"]));
    seats.set("me", "p");
    const swarm = new Swarm();
    const place = (post: string) => (post === "gone" ? null : { x: 0, y: 0 });
    swarm.seat({ seats, place, me: "me", selected: null });
    expect(swarm.crowd.get("p")).toBe(251);
    expect(swarm.bees.size).toBe(6);
    expect(swarm.bees.has("me")).toBe(true);
    seats.set("me", "q");
    swarm.seat({ seats, place, me: "me", selected: null });
    expect(swarm.bees.get("me")!.post).toBe("q");
    seats.clear();
    swarm.seat({ seats, place, me: "me", selected: null });
    for (let i = 0; i < 200; i++) swarm.step(0.3);
    expect(swarm.bees.size).toBe(0);
  });
});
