import type { MapView, ReplayData } from "../../../types/hive-map";
import { heatAt } from "./heat";
import { emptyState, HiveEvent, HiveState } from "./replay";
import type { Sort } from "./sorts";

export const MAP_LIMIT = 40;

export type MomentPost = {
  id: string;
  title: string;
  author: string | null;
  hive: string | null;
  image: string | null;
  hotKey: number;
  votes: number;
  /** upvotes minus downvotes, which is what Top sorts by */
  score: number;
  replies: number;
  createdAt: number | null;
  voted: boolean;
};

/** The hive at one point in time. Live and replay both become this, so everything draws the same way. */
export type Moment = {
  at: number;
  posts: Map<string, MomentPost>;
  hottest: string[];
  /** which post each person is on */
  seats: Map<string, string>;
  online: number;
  /** the heat that counts as warm, see warmth() */
  scale: number;
  /** posts that do not exist yet at this time but have a place waiting on the map */
  upcoming: string[];
};

const VALUE: Record<Sort, (p: MomentPost) => number> = {
  hot: (p) => p.hotKey,
  new: (p) => p.createdAt ?? 0,
  top: (p) => p.score,
};

export function rankPosts(posts: Map<string, MomentPost>, sort: Sort): string[] {
  const value = VALUE[sort];
  return [...posts.values()]
    .sort((a, b) => value(b) - value(a) || (a.id < b.id ? 1 : -1))
    .map((p) => p.id);
}

/** In a busy hive everything is hot, so half of the map sets what "warm" means. */
function heatScale(posts: Map<string, MomentPost>, hottest: string[], at: number) {
  const middle = posts.get(hottest[Math.min(hottest.length, MAP_LIMIT) >> 1]);
  return Math.max(6.5, middle ? heatAt(middle.hotKey, at) / 0.62 : 0);
}

export function liveMoment(view: MapView): Moment {
  const posts = new Map<string, MomentPost>();
  for (const p of view.posts) {
    posts.set(p._id, {
      id: p._id,
      title: p.title,
      author: p.author,
      hive: p.hive ?? null,
      image: p.image,
      hotKey: p.hotKey,
      votes: p.upVotes,
      score: p.upVotes - p.downVotes,
      replies: p.replyCount,
      createdAt: Date.parse(p.createdAt),
      voted: p.userVote === "upVote",
    });
  }
  const seats = new Map<string, string>();
  for (const bee of view.bees) if (bee.post) seats.set(bee.id, bee.post);
  if (view.me.post) seats.set(view.me.id, view.me.post);
  else seats.delete(view.me.id);
  const hottest = rankPosts(posts, "hot");
  return {
    at: view.now,
    posts,
    hottest,
    seats,
    online: view.online,
    scale: heatScale(posts, hottest, view.now),
    upcoming: [],
  };
}

/** The same posts and people, a little later: only the heat has cooled. */
export const later = (moment: Moment, at: number): Moment => ({
  ...moment,
  at,
  scale: heatScale(moment.posts, moment.hottest, at),
});

export const replayStart = (data: ReplayData): HiveState => ({
  ...emptyState(data.start.at),
  posts: new Map(data.start.posts.map(({ _id, ...post }) => [_id, post])),
});

/** Returns a function that turns a replay state into a moment. */
export function pastMoments(data: ReplayData, live: Moment) {
  const created = new Map<string, number>();
  for (const e of data.events) if (e.kind === "post" && e.post) created.set(e.post, e.at);
  const all = [...new Set([...data.start.posts.map((p) => p._id), ...created.keys()])];
  // most posts do not change from one step to the next, so their objects are used again
  const made = new Map<string, MomentPost>();

  return (state: HiveState): Moment => {
    const posts = new Map<string, MomentPost>();
    for (const [id, p] of state.posts) {
      const known = made.get(id);
      if (known && known.hotKey === p.hotKey && known.votes === p.votes && known.replies === p.replies) {
        posts.set(id, known);
        continue;
      }
      const now = live.posts.get(id);
      const post: MomentPost = {
        ...p,
        id,
        title: data.titles[id] ?? now?.title ?? "Deleted post",
        author: now?.author ?? null,
        hive: now?.hive ?? null,
        image: now?.image ?? null,
        score: p.votes,
        createdAt: created.get(id) ?? now?.createdAt ?? null,
        voted: false,
      };
      made.set(id, post);
      posts.set(id, post);
    }
    const hottest = rankPosts(posts, "hot");
    return {
      at: state.at,
      posts,
      hottest,
      seats: new Map(state.seats),
      online: state.seats.size,
      scale: heatScale(posts, hottest, state.at),
      upcoming: all.length <= MAP_LIMIT ? all.filter((id) => !posts.has(id)) : [],
    };
  };
}

export type News = { post: string | null; text: string };

/** One line about an event. It never says who voted: votes are private. */
export function describe(e: HiveEvent, title: string | undefined, name: string | undefined): string | null {
  if (e.kind === "chat") return name ? `${name} wrote in the chat` : "New message in the chat";
  if (!title || e.kind === "move" || e.kind === "unvote") return null;
  const post = `“${title}”`;
  if (e.kind === "post") return name ? `${name} posted ${post}` : `New post: ${post}`;
  if (e.kind === "reply") return name ? `${name} replied to ${post}` : `${post} got a reply`;
  return `${post} got an upvote`;
}

/** What happened between two live updates, newest posts first. */
export function newsBetween(before: Moment, after: Moment): News[] {
  const news: News[] = [];
  for (const [id, p] of after.posts) {
    const old = before.posts.get(id);
    // a post that only climbed into view is not a new post
    if (!old) {
      if (p.createdAt !== null && p.createdAt > before.at) news.unshift({ post: id, text: `New post: “${p.title}”` });
    } else if (p.replies > old.replies) news.push({ post: id, text: `“${p.title}” got a reply` });
    else if (p.votes > old.votes) news.push({ post: id, text: `“${p.title}” got an upvote` });
  }
  return news;
}

/** Index of the first event after `moment`, in a list sorted oldest first. */
export function firstAfter(events: readonly HiveEvent[], moment: number) {
  let low = 0;
  let high = events.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (events[mid].at <= moment) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** How much happened in each equal part of the day, from 0 to 1. */
export function activityBars(events: readonly HiveEvent[], from: number, to: number, count = 48) {
  const bars = new Array<number>(count).fill(0);
  for (const e of events) {
    const i = Math.floor(((e.at - from) / (to - from)) * count);
    bars[Math.max(0, Math.min(count - 1, i))]++;
  }
  const most = Math.max(1, ...bars);
  return bars.map((n) => n / most);
}
