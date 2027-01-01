import { describe, expect, it } from "vitest";
import type { MapView } from "../../../types/hive-map";
import { guestName, readGuest, signGuest } from "../guestToken";
import { networkKey, networkOf } from "../network";
import { readJson } from "../readJson";
import { addHeat, heatAt, removeHeat, WEIGHT } from "./heat";
import { mergeView, withSeat, withVotes } from "./mapView";
import { escapeHtml, sealedContent, sealId } from "./seal";
import { movesTo, seatNow } from "./seats";

const NOW = Date.UTC(2026, 11, 28);
const HOUR = 3_600_000;
const START = NOW - 24 * HOUR;
const ID = "a".repeat(24);

describe("guest cookie", () => {
  const token = signGuest({ id: ID, name: "Quiet Fern" }, "secret");

  it("reads back what was signed", () => {
    expect(readGuest(token, "secret")).toEqual({ id: ID, name: "Quiet Fern" });
    const name = guestName();
    expect(readGuest(signGuest({ id: ID, name }, "s"), "s")?.name).toBe(name);
  });

  it("refuses anything that was changed", () => {
    const [id, name, signature] = token.split(".");
    for (const bad of [
      undefined, "", "x", `${id}.${name}`, `${id}.${name}.`, `${"b".repeat(24)}.${name}.${signature}`,
      `${id}.Loud-Fern.${signature}`, `${id}.${name}.${"A".repeat(43)}`, `${token}A`, `${token}.x`,
    ]) expect(readGuest(bad, "secret")).toBeNull();
    expect(readGuest(token, "other")).toBeNull();
  });
});

describe("network", () => {
  it("treats one household as one network", () => {
    expect(networkOf("203.0.113.9")).toBe("203.0.113.9");
    expect(networkOf("::ffff:203.0.113.9")).toBe("203.0.113.9");
    expect(networkOf("2001:db8:1:2:3:4:5:6")).toBe("2001:db8:1:2");
    expect(networkOf("2001:0db8:1:2::9")).toBe(networkOf("2001:db8:1:2:ffff::1"));
    expect(networkOf("::1")).toBe("0:0:0:0");
  });

  it("does not contain the address", () => {
    const key = networkKey(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }), "s");
    expect(key).toBe(networkKey(new Headers({ "x-forwarded-for": "203.0.113.9" }), "s"));
    expect(key).not.toBe(networkKey(new Headers({ "x-forwarded-for": "203.0.113.9" }), "t"));
    expect(key).not.toContain("203");
  });
});

describe("readJson", () => {
  const post = (body: string) => new Request("http://x", { method: "POST", body });
  it("reads small JSON and refuses the rest", async () => {
    expect(await readJson(post('{"a":1}'))).toEqual({ a: 1 });
    expect(await readJson(post("{"))).toBeNull();
    expect(await readJson(post(JSON.stringify("x".repeat(9000))))).toBeNull();
    expect(await readJson(new Request("http://x", { method: "POST" }))).toBeNull();
  });
});

describe("seats", () => {
  const seat = (post: string | null, ago: number) => ({ post, seatAt: new Date(NOW - ago) });

  it("logs only real changes", () => {
    expect(movesTo("a", null, NOW)).toEqual([{ post: "a", at: NOW }]);
    expect(movesTo(null, null, NOW)).toEqual([]);
    expect(movesTo("a", seat("a", 5000), NOW)).toEqual([]);
    expect(movesTo("b", seat("a", 5000), NOW)).toEqual([{ post: "b", at: NOW }]);
    expect(movesTo(null, seat("a", 5000), NOW)).toEqual([{ post: null, at: NOW }]);
  });

  it("says when someone left who comes back later", () => {
    expect(movesTo("a", seat("a", HOUR), NOW)).toEqual([{ post: null, at: NOW - HOUR }, { post: "a", at: NOW }]);
    expect(movesTo(null, seat("a", HOUR), NOW)).toEqual([{ post: null, at: NOW - HOUR }]);
    expect(seatNow(seat("a", 25_000), NOW)).toBeNull();
    expect(seatNow({ post: "a" }, NOW)).toBeNull();
  });
});

describe("sealed posts", () => {
  it("cannot contain HTML", () => {
    expect(escapeHtml(`<img src=x onerror="a('b')">&amp;`)).toBe(
      "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;amp;"
    );
    const { blocks } = sealedContent([{ text: "<b>\nhi", author: "<i>" }], 1);
    expect(blocks[0].data).toEqual({ text: "&lt;b&gt;<br>hi", caption: "&lt;i&gt;", alignment: "left" });
  });

  it("have one id per person, title and set of messages", () => {
    const id = sealId("u", "h", "t", ["1", "2"]);
    expect(id).toMatch(/^[a-f\d]{24}$/);
    expect(sealId("u", "h", "t", ["2", "1"])).toBe(id);
    for (const other of [sealId("v", "h", "t", ["1", "2"]), sealId("u", "h", "x", ["1", "2"]), sealId("u", "h", "t", ["1"])])
      expect(other).not.toBe(id);
  });
});

describe("map view", () => {
  const post = (id: string) => ({
    _id: id, title: id, author: "maya", image: null, hotKey: 1, replyCount: 0, createdAt: "", upVotes: 1, downVotes: 0, userVote: null,
  });
  const me = { id: "me", name: "Quiet Fern", guest: true, post: null };
  const view: MapView = { now: 1, posts: [post("a"), post("b")], bees: [me], online: 1, hive: { _id: "h", name: "h" }, me };
  const copy = () => structuredClone({ posts: view.posts, bees: view.bees, online: 1, now: 2 });

  it("stays the same object when nothing happened", () => {
    expect(mergeView(view, copy())).toBe(view);
    expect(withSeat(view, null)).toBe(view);
    expect(withVotes(view, new Map())).toBe(view);
  });

  it("changes only what changed", () => {
    const news = copy();
    news.posts[1].upVotes = 2;
    const next = mergeView(view, news);
    expect(next).not.toBe(view);
    expect(next.posts[0]).toBe(view.posts[0]);
    expect(next.posts[1].upVotes).toBe(2);
    expect(next.bees).toBe(view.bees);
    expect(mergeView(view, { ...copy(), posts: [...copy().posts].reverse() }).posts.map((p) => p._id)).toEqual(["b", "a"]);
    expect(withSeat(view, "a").bees[0].post).toBe("a");
    expect(withVotes(view, new Map([["a", { upVotes: 2, downVotes: 0, userVote: "upVote" as const }]])).posts[0].userVote).toBe("upVote");
  });
});
