import type { HiveEvent } from "../src/lib/hive/replay";
import type { VoteState } from "./vote";

/** A post as the map needs it. The full text comes from the post's own page. */
export type MapPost = VoteState & {
  _id: string;
  title: string;
  /** public username */
  author: string;
  hotKey: number;
  replyCount: number;
  createdAt: string;
};

/** One person who has the hive open. `post` is the cell they are on. */
export type MapBee = {
  id: string;
  name: string;
  guest: boolean;
  post: string | null;
};

/** POST /api/hive/map  { hiveId, post }: "I'm here, on this cell. What's new?" */
export type MapUpdate = {
  /** server clock, in ms */
  now: number;
  /** the hottest posts, hottest first */
  posts: MapPost[];
  /** at most 200; `online` is the real number */
  bees: MapBee[];
  online: number;
};

/** GET /api/hive/map?hiveName=  Works without signing in, and never needs a second request to draw. */
export type MapView = MapUpdate & {
  hive: { _id: string; name: string };
  me: MapBee;
};

/** GET /api/hive/replay?hiveId=  The hive 24 hours ago, and everything since. */
export type ReplayData = {
  start: {
    at: number;
    posts: { _id: string; hotKey: number; votes: number; replies: number }[];
  };
  /** oldest first */
  events: HiveEvent[];
  /** titles of every post named above */
  titles: Record<string, string>;
  end: number;
};

/** POST /api/hive/seal  Turns chat messages into a post that credits everyone quoted. */
export type SealRequest = { hiveId: string; title: string; messageIds: string[] };
export type SealResult = { postId: string };
