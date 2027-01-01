import { describe, expect, it } from "vitest";
import type { MapView } from "../../../types/hive-map";
import { guestName, readGuest, signGuest } from "../guestToken";
import { networkKey, networkOf } from "../network";
import { readJson } from "../readJson";
import { addHeat, heatAt, removeHeat, WEIGHT } from "./heat";
import { mergeView, withSeat, withVotes } from "./mapView";
import { createReplay } from "./replay";
import { buildReplay, LogLine, PostNow, ReplaySource } from "./replayData";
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

/** Plays three random days the way the routes do, and keeps what the database would hold. */
function simulate(seed: number) {
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const posts = new Map<string, PostNow>();
  const votes = new Map<string, { actor: string; post: string; at: number; up: boolean }>();
  const replies: ReplaySource["replies"] = [];
  let log: LogLine[] = [];
  const visited = new Set<string>();
  const logSince = NOW - 30 * HOUR; // the activity log is younger than the site
  const write = (line: LogLine) => line.at >= logSince && log.push(line);

  const times = Array.from({ length: 6000 }, () => NOW - random() * 72 * HOUR).sort((a, b) => a - b);
  times.forEach((at, i) => {
    const actor = `u${Math.floor(random() * 30)}`;
    const all = [...posts.values()];
    if (all.length < 5 || random() < 0.02) {
      posts.set(`p${i}`, {
        _id: `p${i}`, title: `t${i}`, author: actor, createdAt: at, upVotes: 0, replyCount: 0,
        hotKey: addHeat(null, WEIGHT.post, at),
      });
      return;
    }
    const post = all[Math.floor(random() * all.length)];
    const id = post._id;
    const pick = random();
    if (pick < 0.004) {
      posts.delete(id); // like /api/post/delete
      log = log.filter((line) => line.post !== id);
      votes.forEach((vote, key) => vote.post === id && votes.delete(key));
    } else if (pick < 0.6) {
      const key = `${actor}-${id}`;
      const old = votes.get(key);
      const up = random() < 0.7;
      if (old?.up) {
        post.upVotes--;
        post.hotKey = removeHeat(post.hotKey, WEIGHT.vote, old.at);
        write({ kind: "unvote", actor, post: id, at, since: old.at });
      }
      if (old?.up === up) votes.delete(key);
      else {
        votes.set(key, { actor, post: id, at, up });
        if (up) {
          post.upVotes++;
          post.hotKey = addHeat(post.hotKey, WEIGHT.vote, at);
        }
      }
    } else if (pick < 0.75) {
      replies.push({ actor, post: id, at });
      post.replyCount++;
      post.hotKey = addHeat(post.hotKey, WEIGHT.reply, at);
    } else if (pick < 0.95) {
      const to = random() < 0.1 ? null : id;
      const again = visited.has(`${actor}-${to}`);
      if (to && at >= logSince && !again) {
        visited.add(`${actor}-${to}`);
        post.hotKey = addHeat(post.hotKey, WEIGHT.move, at);
      }
      write({ kind: "move", actor, post: to, at, again });
    } else write({ kind: "chat", actor, post: null, at });
  });
  const source: ReplaySource = {
    posts: [...posts.values()],
    votes: [...votes.values()].filter((v) => v.up),
    replies,
    log,
  };
  return source;
}

describe("replay data", () => {
  const play = (source: ReplaySource, limit?: number) => {
    const data = buildReplay(source, START, NOW, limit);
    const start = {
      at: data.start.at,
      posts: new Map(data.start.posts.map(({ _id, ...post }) => [_id, post])),
      seats: new Map<string, string>(),
      chats: 0,
    };
    return { data, state: createReplay(start, data.events).at(NOW) };
  };

  const endsAtStored = (source: ReplaySource, limit?: number) => {
    const { data, state } = play(source, limit);
    expect(state.posts.size).toBe(source.posts.length);
    for (const post of source.posts) {
      const shown = state.posts.get(post._id)!;
      expect([shown.votes, shown.replies]).toEqual([post.upVotes, post.replyCount]);
      expect(heatAt(shown.hotKey, NOW)).toBeCloseTo(heatAt(post.hotKey, NOW), 4);
    }
    return data;
  };

  it("ends at the stored numbers for random days with withdrawn, switched and old votes and deleted posts", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const data = endsAtStored(simulate(seed));
      expect(data.start.posts.length).toBeGreaterThan(0);
      expect(data.events.some((e) => e.kind === "unvote" && e.since! < START)).toBe(true);
    }
  });

  it("starts from the true numbers of a day ago", () => {
    const at = NOW - 40 * HOUR;
    const old = addHeat(addHeat(null, WEIGHT.post, at), WEIGHT.vote, at + HOUR);
    // since then: that vote was withdrawn, another one and a reply came
    let hotKey = removeHeat(old, WEIGHT.vote, at + HOUR);
    hotKey = addHeat(addHeat(hotKey, WEIGHT.vote, NOW - 2 * HOUR), WEIGHT.reply, NOW - HOUR);
    const { data } = play({
      posts: [{ _id: "p", title: "t", author: "a", createdAt: at, hotKey, upVotes: 1, replyCount: 1 }],
      votes: [{ actor: "b", post: "p", at: NOW - 2 * HOUR }],
      replies: [{ actor: "b", post: "p", at: NOW - HOUR }],
      log: [{ kind: "unvote", actor: "a", post: "p", at: NOW - 3 * HOUR, since: at + HOUR }],
    });
    expect(data.start.posts[0]).toMatchObject({ votes: 1, replies: 0 });
    expect(heatAt(data.start.posts[0].hotKey, START)).toBeCloseTo(heatAt(old, START), 4);
  });

  it("starts later, and still ends right, when there is too much", () => {
    const data = endsAtStored(simulate(3), 200);
    // a withdrawn vote from before the new start is one line fewer
    expect(data.events.length).toBeLessThanOrEqual(200);
    expect(data.events.length).toBeGreaterThan(150);
    expect(data.start.at).toBeGreaterThan(START);
  });

  it("shows a repeated visit, but it adds no heat", () => {
    const post = { _id: "p", title: "t", author: "a", createdAt: START - HOUR, hotKey: 0, upVotes: 0, replyCount: 0 };
    post.hotKey = addHeat(addHeat(null, WEIGHT.post, post.createdAt), WEIGHT.move, NOW - 3000);
    const line = (at: number, id: string | null, again = false): LogLine => ({ kind: "move", actor: "b", post: id, at, again });
    const source = { posts: [post], votes: [], replies: [] };
    const log = [line(NOW - 3000, "p"), line(NOW - 2000, null), line(NOW - 1000, "p", true)];
    expect(endsAtStored({ ...source, log }).events).toHaveLength(3);
    const { state } = play({ ...source, log });
    expect([...state.seats.values()]).toEqual(["p"]);
    const later = play({ ...source, log: [line(NOW - 3000, "p"), line(NOW - 2000, "gone")] });
    expect(later.state.seats.size).toBe(0);
  });

  it("does not tell who voted", () => {
    const post = { _id: "p", title: "t", author: "a", createdAt: START - HOUR, hotKey: 0, upVotes: 0, replyCount: 0 };
    post.hotKey = addHeat(addHeat(null, WEIGHT.post, post.createdAt), WEIGHT.move, NOW - 3000);
    const { events } = buildReplay(
      {
        posts: [post],
        votes: [{ actor: "secret-voter", post: "p", at: NOW - HOUR }],
        replies: [{ actor: "secret-voter", post: "p", at: NOW - HOUR }],
        log: [{ kind: "unvote", actor: "secret-voter", post: "p", at: NOW - 100, since: NOW - 200 }],
      },
      NOW - 24 * HOUR,
      NOW
    );
    expect(JSON.stringify(events)).not.toContain("secret-voter");
    expect(events.filter((e) => e.kind === "vote" || e.kind === "unvote").map((e) => e.actor)).toEqual(["", "", ""]);
  });
});
