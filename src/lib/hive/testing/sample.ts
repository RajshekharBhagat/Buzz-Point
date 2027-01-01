import type { MapView, ReplayData } from "../../../../types/hive-map";
import { firstAfter } from "../moment";
import { random } from "../random";
import { createReplay, emptyState, HiveEvent, HiveState } from "../replay";
import { madeUpName, madeUpReply, madeUpText, madeUpTitle, SAMPLE_CHATS, SAMPLE_PEOPLE, SAMPLE_POSTS } from "./sampleContent";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** The made-up people go on living this long after `now`, so the sample does not stand still. */
const AHEAD = 30 * MINUTE;

export type SampleReply = { author: string; text: string; at: number };
export type SamplePost = { title: string; author: string; createdAt: number; text: string; replies: SampleReply[] };

export type SampleHive = {
  view: MapView;
  replay: ReplayData;
  /** what happens after `now`, oldest first */
  later: HiveEvent[];
  /** what there is to read when someone opens a sample post */
  posts: Map<string, SamplePost>;
  /** turns a replay state into what the server would send at that moment */
  viewAt(state: HiveState): MapView;
};

type Draft = { hive: MapView["hive"]; people: { id: string; name: string }[]; posts: Map<string, SamplePost>; log: HiveEvent[] };

// shaped like database ids, but no real one starts with this
const makeId = (kind: number, n: number) => `ffffff0${kind}${n.toString(16).padStart(16, "0")}`;
export const SAMPLE_ME = makeId(0, 1);

/** Moves a person from post to post between two times, and out again if `leaves`. */
function visit(log: HiveEvent[], actor: string, from: number, to: number, leaves: boolean, r: () => number, choose: (at: number) => string, minutes: number, seen?: (at: number, post: string) => void) {
  for (let at = from; at < to; at += (minutes + r() * minutes * 3) * MINUTE) {
    const post = choose(at);
    log.push({ at, kind: "move", actor, post });
    seen?.(at, post);
  }
  if (leaves) log.push({ at: to, kind: "move", actor, post: null });
}

/** One vote per person per post, and nobody votes for their own. */
function voter(log: HiveEvent[], posts: Map<string, SamplePost>, nameOf: Map<string, string>) {
  const cast = new Set<string>();
  return (at: number, post: string, actor: string) => {
    const key = `${actor} ${post}`;
    if (cast.has(key) || posts.get(post)!.author === nameOf.get(actor)) return;
    cast.add(key);
    log.push({ at, kind: "vote", actor, post });
  };
}

function quietDay(now: number): Draft {
  const r = random(20261);
  const people = SAMPLE_PEOPLE.map((name, i) => ({ id: makeId(1, i), name }));
  const idOf = new Map(people.map((p) => [p.name, p.id]));
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const posts = new Map<string, SamplePost>();
  const log: HiveEvent[] = [];
  const vote = voter(log, posts, nameOf);

  SAMPLE_POSTS.forEach(([hours, author, title, text, replies], i) => {
    const id = makeId(2, i);
    const createdAt = now - hours * HOUR;
    const others = SAMPLE_PEOPLE.filter((name) => name !== author);
    const said = replies.map((reply, k) => ({
      author: others[(i * 5 + k * 3) % others.length],
      text: reply,
      at: createdAt + (now - createdAt) * Math.min(0.95, ((k + 1) / (replies.length + 0.6)) * (hours > 24 ? 0.35 : 0.9)),
    }));
    posts.set(id, { title, author, createdAt, text, replies: said });
    log.push({ at: createdAt, kind: "post", actor: idOf.get(author)!, post: id });
    for (const reply of said) log.push({ at: reply.at, kind: "reply", actor: idOf.get(reply.author)!, post: id });
    if (hours > 24) for (const p of people) if (r() < 0.4) vote(createdAt + r() * 4 * HOUR, id, p.id);
  });
  for (const [hours, name] of SAMPLE_CHATS) log.push({ at: now - hours * HOUR, kind: "chat", actor: idOf.get(name)! });

  const all = [...posts].map(([id, p]) => ({ id, at: p.createdAt }));
  // newer posts draw more people, but the old ones are never quite forgotten
  const choose = (at: number) => {
    const open = all.filter((p) => p.at < at);
    const pull = open.map((p) => 1 / (1 + (at - p.at) / HOUR / 2.5) + 0.03);
    let k = r() * pull.reduce((a, b) => a + b, 0);
    let i = 0;
    while ((k -= pull[i]) > 0 && i < open.length - 1) i++;
    return open[i].id;
  };
  people.forEach(({ id }, i) => {
    const seen = (at: number, post: string) => r() < 0.6 && vote(at + 0.6 * MINUTE, post, id);
    const morning = now - DAY + (3 + r() * 13) * HOUR;
    visit(log, id, morning, morning + (1.2 + r() * 1.6) * HOUR, true, r, choose, 4, seen);
    const evening = now - DAY + (i < 9 ? 20.8 + r() * 1.6 : 17 + r() * 2) * HOUR;
    // nine people are still here now, and livelier, so that a visitor sees the hive move
    if (i >= 9) visit(log, id, evening, evening + 1.5 * HOUR, true, r, choose, 4, seen);
    else {
      visit(log, id, evening, now - MINUTE, false, r, choose, 4, seen);
      visit(log, id, now + r() * 0.4 * MINUTE, now + AHEAD, false, r, choose, 0.15, (at, post) => r() < 0.5 && vote(at + 0.05 * MINUTE, post, id));
    }
  });
  return { hive: { _id: makeId(9, 1), name: "pixelart" }, people, posts, log };
}

const CROWD = 3000;

function busyDay(now: number): Draft {
  const r = random(3000);
  const people = Array.from({ length: CROWD }, (_, i) => ({ id: makeId(3, i), name: madeUpName(i) }));
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const posts = new Map<string, SamplePost>();
  const log: HiveEvent[] = [];
  const vote = voter(log, posts, nameOf);
  const end = now + AHEAD;
  const used = new Set<string>();
  // more happens in the evening than at night
  const when = () => {
    for (;;) {
      const at = now - r() * DAY;
      if (r() < 0.3 + 0.7 * (0.5 + 0.5 * Math.cos(((at - now) / DAY) * 2 * Math.PI))) return at;
    }
  };

  for (let i = 0; i < CROWD; i++) {
    const id = makeId(4, i);
    const createdAt = r() < 0.4 ? now - DAY - r() * 2 * DAY : when();
    const author = people[Math.floor(r() * CROWD)];
    const post: SamplePost = { title: madeUpTitle(r, used), author: author.name, createdAt, text: madeUpText(r), replies: [] };
    posts.set(id, post);
    log.push({ at: createdAt, kind: "post", actor: author.id, post: id });
    // most posts get a few votes, a handful get hundreds
    const fans = Math.round(3 / (r() * 0.985 + 0.015) ** 0.85);
    const first = Math.floor(r() * CROWD);
    for (let f = 0; f < fans; f++) {
      const at = createdAt - Math.log(1 - r()) * 3.2 * HOUR;
      if (at > end) continue;
      const fan = people[(first + f) % CROWD];
      vote(at, id, fan.id);
      if (r() < 0.14 && at + MINUTE < end) {
        post.replies.push({ author: fan.name, text: madeUpReply(r), at: at + MINUTE });
        log.push({ at: at + MINUTE, kind: "reply", actor: fan.id, post: id });
      }
    }
    post.replies.sort((a, b) => a.at - b.at);
  }

  // people go where others have just been
  const trail = log.filter((e) => e.kind !== "post").sort((a, b) => a.at - b.at);
  const choose = (at: number) => {
    const next = firstAfter(trail, at);
    return trail[Math.max(0, next - 1 - Math.floor(r() * Math.min(next, 300)))].post!;
  };
  for (const { id } of people) {
    const here = r() < 0.8;
    const start = here ? now - DAY + r() * 16 * HOUR : when();
    if (!here || r() < 0.4) visit(log, id, start, Math.min(now - MINUTE, start + (0.4 + r() * 1.3) * HOUR), true, r, choose, 5);
    if (here) visit(log, id, now - (0.1 + r() ** 2 * 7) * HOUR, end, false, r, choose, 5);
  }
  for (let i = 0; i < 420; i++) log.push({ at: when(), kind: "chat", actor: people[Math.floor(r() * CROWD)].id });
  return { hive: { _id: makeId(9, 2), name: "pixelart" }, people, posts, log };
}

/** A made-up hive that is always the same for the same `now`. Label it as sample activity wherever it is shown. */
export function createSample(now: number, busy = false): SampleHive {
  const { hive, people, posts, log } = busy ? busyDay(now) : quietDay(now);
  // dates are sent as whole milliseconds, so the log uses them too
  for (const e of log) e.at = Math.round(e.at);
  for (const p of posts.values()) {
    p.createdAt = Math.round(p.createdAt);
    for (const reply of p.replies) reply.at = Math.round(reply.at);
  }
  log.sort((a, b) => a.at - b.at);
  const start = now - DAY;
  const today = firstAfter(log, start);
  const end = firstAfter(log, now);
  const before = createReplay(emptyState(log[0].at), log.slice(0, today), Infinity).at(start);
  const replay: ReplayData = {
    start: { at: start, posts: [...before.posts].map(([_id, p]) => ({ _id, ...p })) },
    events: log.slice(today, end),
    titles: Object.fromEntries([...posts].filter(([, p]) => p.createdAt <= now).map(([id, p]) => [id, p.title])),
    end: now,
  };

  const viewAt = (state: HiveState): MapView => {
    const shown = [...state.posts].sort(([, a], [, b]) => b.hotKey - a.hotKey);
    return {
      now: state.at,
      hive,
      me: { id: SAMPLE_ME, name: "You", guest: true, post: shown[0]?.[0] ?? null },
      posts: shown.map(([_id, { hotKey, votes, replies }]) => {
        const { title, author, createdAt } = posts.get(_id)!;
        return { _id, title, author, image: null, hotKey, upVotes: votes, downVotes: 0, userVote: null, replyCount: replies, createdAt: new Date(createdAt).toISOString() };
      }),
      bees: people.filter((p) => state.seats.has(p.id)).map(({ id, name }) => ({ id, name, guest: false, post: state.seats.get(id)! })),
      online: state.seats.size + 1,
    };
  };

  const state = createReplay({ ...emptyState(start), posts: before.posts }, replay.events, Infinity).at(now);
  return { view: viewAt(state), replay, later: log.slice(end), posts, viewAt };
}
