import type { ReplayData } from "../../../types/hive-map";
import { eventKey, WEIGHT } from "./heat";
import type { HiveEvent } from "./replay";

/** A post with its numbers as they are now. */
export type PostNow = {
  _id: string;
  title: string;
  author: string;
  createdAt: number;
  hotKey: number;
  upVotes: number;
  replyCount: number;
};
type Done = { actor: string; post: string; at: number };
export type LogLine = {
  kind: "unvote" | "move" | "chat";
  actor: string;
  post: string | null;
  at: number;
  since?: number;
  again?: boolean;
};
export type ReplaySource = {
  posts: PostNow[];
  /** up votes that still stand */
  votes: Done[];
  replies: Done[];
  /** only what is stored nowhere else: withdrawn votes, moves and chat */
  log: LogLine[];
};

/**
 * Everything that happened from `start` on, oldest first.
 * Votes and replies come from the stored ones, not from the activity log,
 * because the log is younger than the site and may miss a line.
 */
function eventsSince(start: number, { posts, votes, replies, log }: ReplaySource): HiveEvent[] {
  const known = new Set(posts.map((post) => post._id));
  const events: HiveEvent[] = [];
  const add = (event: HiveEvent) => {
    if (event.at >= start && (event.post == null || known.has(event.post))) events.push(event);
  };
  for (const post of posts) add({ at: post.createdAt, kind: "post", actor: post.author, post: post._id });
  for (const { actor, post, at } of votes) add({ at, kind: "vote", actor, post });
  for (const { actor, post, at } of replies) add({ at, kind: "reply", actor, post });

  const seated = new Set<string>();
  for (const { kind, actor, post, at, since, again } of [...log].sort((a, b) => a.at - b.at)) {
    if (at < start) continue;
    if (kind === "chat") add({ at, kind, actor });
    else if (kind === "unvote") {
      if (!post || since === undefined) continue;
      add({ at: since, kind: "vote", actor, post }); // it counted until it was withdrawn
      add({ at, kind, actor, post, since });
    } else if (post && known.has(post)) {
      add({ at, kind, actor, post, ...(again && { again }) });
      seated.add(actor);
    } else if (seated.delete(actor)) {
      // the post is not included, so the replay only shows the person leaving
      add({ at, kind, actor, post: null });
    }
  }
  // posts first, so nothing happens to a post before it exists
  return events.sort((a, b) => a.at - b.at || Number(b.kind === "post") - Number(a.kind === "post"));
}

/** Works back from a post's numbers now to its numbers at `start`. */
function postAt(start: number, post: PostNow, events: HiveEvent[]) {
  let votes = post.upVotes;
  let replies = post.replyCount;
  let share = 1; // of the heat it has now
  const heat = (weight: number, at: number) => 2 ** (eventKey(weight, at) - post.hotKey);
  for (const { kind, at, since = at, again } of events) {
    if (kind === "vote") {
      votes--;
      share -= heat(WEIGHT.vote, at);
    } else if (kind === "unvote") {
      votes++;
      share += heat(WEIGHT.vote, since);
    } else if (kind === "reply") {
      replies--;
      share -= heat(WEIGHT.reply, at);
    } else if (kind === "move" && !again) share -= heat(WEIGHT.move, at);
  }
  const coldest = eventKey(WEIGHT.post, post.createdAt); // as if nothing but posting had happened
  const hotKey = share > 0 ? Math.max(coldest, post.hotKey + Math.log2(share)) : coldest;
  return { _id: post._id, hotKey, votes: Math.max(0, votes), replies: Math.max(0, replies) };
}

/** With more than `limit` events the replay starts later, so that it stays complete. */
export function buildReplay(source: ReplaySource, start: number, end: number, limit = 3000): ReplayData {
  let events = eventsSince(start, source);
  if (events.length > limit) {
    start = events[events.length - limit].at;
    events = eventsSince(start, source);
  }
  const byPost = new Map<string, HiveEvent[]>();
  for (const event of events) {
    if (!event.post) continue;
    const list = byPost.get(event.post);
    if (list) list.push(event);
    else byPost.set(event.post, [event]);
  }
  // Anyone can open a replay, so it must not tell who voted for what. Votes name
  // nobody: posts and replies are public, and a shared alias would give them away.
  const aliases = new Map<string, string>();
  const alias = ({ kind, actor }: HiveEvent) => {
    if (kind === "vote" || kind === "unvote") return "";
    if (!aliases.has(actor)) aliases.set(actor, String(aliases.size + 1));
    return aliases.get(actor)!;
  };
  return {
    start: {
      at: start,
      posts: source.posts
        .filter((post) => post.createdAt < start)
        .map((post) => postAt(start, post, byPost.get(post._id) ?? [])),
    },
    events: events.map((event) => ({ ...event, actor: alias(event) })),
    titles: Object.fromEntries(source.posts.map((post) => [post._id, post.title])),
    end,
  };
}
