import type { MapView } from "../../../types/hive-map";
import { heatAt } from "./heat";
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

/** What the map and the list beside it draw. */
export type Moment = {
  at: number;
  posts: Map<string, MomentPost>;
  hottest: string[];
  /** which post each person is on */
  seats: Map<string, string>;
  online: number;
  /** the heat that counts as warm, see warmth() */
  scale: number;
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
  };
}

/** The same posts and people, a little later: only the heat has cooled. */
export const later = (moment: Moment, at: number): Moment => ({
  ...moment,
  at,
  scale: heatScale(moment.posts, moment.hottest, at),
});

export type News = { post: string | null; text: string };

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
