import { describe, expect, it } from "vitest";
import { Comb } from "../../components/hive/canvas/comb";
import { FLOWER, neighbour, patchCentres, spiral } from "../../components/hive/canvas/hex";
import { Swarm } from "../../components/hive/canvas/swarm";
import { activityBars, describe as tell, firstAfter, liveMoment, newsBetween, pastMoments, rankPosts, replayStart } from "./moment";
import { pictureOf } from "./picture";
import { createReplay } from "./replay";
import { createSample, SAMPLE_ME } from "./testing/sample";

const NOW = Date.UTC(2026, 11, 28, 20);
const HOUR = 3_600_000;

describe.each([["quiet", false, 30, 12], ["busy", true, 3000, 3000]] as const)("%s sample", (_, busy, posts, people) => {
  const sample = createSample(NOW, busy);
  const { view, replay } = sample;
  const events = replay.events;

  it("has the promised size and is the same every time", () => {
    expect(view.posts).toHaveLength(posts);
    const actors = new Set(events.map((e) => e.actor));
    expect(actors.size).toBeLessThanOrEqual(people);
    expect(actors.size).toBeGreaterThan(people * 0.95);
    const again = createSample(NOW, busy);
    expect(again.view).toEqual(view);
    expect(again.replay.events).toEqual(events);
  });

  it("is live exactly what its replay ends with", () => {
    const end = pastMoments(replay, liveMoment(view))(createReplay(replayStart(replay), events).at(replay.end));
    const live = liveMoment(view);
    expect(end.hottest).toEqual(live.hottest);
    for (const [id, p] of live.posts) {
      const { votes, replies, title, author, createdAt, hotKey } = end.posts.get(id)!;
      expect([votes, replies, title, author, createdAt]).toEqual([p.votes, p.replies, p.title, p.author, p.createdAt]);
      expect(hotKey).toBeCloseTo(p.hotKey, 6);
    }
    live.seats.delete(SAMPLE_ME);
    expect(new Map([...end.seats].sort())).toEqual(new Map([...live.seats].sort()));
    expect(view.online).toBe(end.online + 1);
  });

  it("counts one vote per person per post, on posts that exist", () => {
    const start = new Map(replay.start.posts.map((p) => [p._id, p.votes]));
    const known = new Set(start.keys());
    const cast = new Set<string>();
    const counts = new Map(start);
    let last = replay.start.at;
    for (const e of [...events, ...sample.later]) {
      expect(e.at).toBeGreaterThanOrEqual(last);
      last = e.at;
      if (e.kind === "post") known.add(e.post!);
      else if (e.post) expect(known.has(e.post)).toBe(true);
      if (e.kind !== "vote") continue;
      expect(cast.has(e.actor + e.post)).toBe(false);
      cast.add(e.actor + e.post);
      if (e.at <= NOW) counts.set(e.post!, (counts.get(e.post!) ?? 0) + 1);
    }
    for (const p of view.posts) {
      expect(p.upVotes).toBe(counts.get(p._id) ?? 0);
      expect(p.upVotes).toBeLessThan(people);
      expect(p._id).toMatch(/^[a-f\d]{24}$/);
      expect(replay.titles[p._id]).toBe(p.title);
    }
  });

  it("has as many replies to read as it counts", () => {
    for (const p of view.posts) {
      expect(sample.posts.get(p._id)!.replies.filter((r) => r.at <= NOW)).toHaveLength(p.replyCount);
    }
  });
});

describe("moments", () => {
  const { view, replay } = createSample(NOW);
  const live = liveMoment(view);

  it("ranks by heat, age and score", () => {
    const value = { hot: "hotKey", new: "createdAt", top: "score" } as const;
    for (const sort of ["hot", "new", "top"] as const) {
      const row = rankPosts(live.posts, sort).map((id) => live.posts.get(id)![value[sort]]!);
      expect(row).toEqual([...row].sort((a, b) => b - a));
    }
  });

  it("keeps a place for posts that are not written yet", () => {
    const early = pastMoments(replay, live)(createReplay(replayStart(replay), replay.events).at(replay.start.at));
    expect(early.posts.size + early.upcoming.length).toBe(live.posts.size);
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

  it("finds events by time and draws the day as bars", () => {
    const events = [1, 2, 2, 9].map((at) => ({ at, kind: "chat" as const, actor: "a" }));
    expect([0, 1, 2, 5, 9].map((t) => firstAfter(events, t))).toEqual([0, 1, 3, 3, 4]);
    expect(activityBars(events, 0, 10, 5)).toEqual([0.5, 1, 0, 0, 0.5]);
    expect(activityBars([], 0, HOUR, 2)).toEqual([0, 0]);
  });

  it("tells what happened, but never who voted", () => {
    const e = { at: 1, kind: "vote" as const, actor: "a", post: "p" };
    expect(tell(e, "Low tide", "Maya")).toBe("“Low tide” got an upvote");
    expect(tell({ ...e, kind: "reply" }, "Low tide", "Maya")).toBe("Maya replied to “Low tide”");
    expect(tell({ ...e, kind: "reply" }, "Low tide", undefined)).toBe("“Low tide” got a reply");
    expect(tell({ ...e, kind: "move" }, "Low tide", "Maya")).toBeNull();
  });
});

describe("map of the hives", () => {
  const live = liveMoment(createSample(NOW).view);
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
