import type { MapUpdate, MapView } from "../../../types/hive-map";
import type { VoteState } from "../../../types/vote";

type Row = Record<string, unknown>;
const same = (a: Row, b: Row) => Object.keys(b).every((key) => a[key] === b[key]);

/** Keeps every object that did not change, and the list itself if none did. */
function keep<T extends object>(before: T[], after: T[], id: (row: T) => string): T[] {
  const old = new Map(before.map((row) => [id(row), row]));
  const next = after.map((row) => {
    const known = old.get(id(row));
    return known && same(known as Row, row as Row) ? known : row;
  });
  return next.length === before.length && next.every((row, i) => row === before[i]) ? before : next;
}

/** True if the order is the same too, or if there is no news about it. */
const sameList = (before: string[] | undefined, after: string[] | undefined) =>
  !after || (after.length === before?.length && after.every((name, i) => name === before[i]));

/**
 * Puts news into the view. Returns the same object when only the clock moved
 * on, so that the map is not drawn again for nothing.
 */
export function mergeView(view: MapView, news: Partial<MapUpdate> & Partial<Pick<MapView, "me" | "hives">>): MapView {
  const next: MapView = {
    ...view,
    ...news,
    posts: news.posts ? keep(view.posts, news.posts, (post) => post._id) : view.posts,
    bees: news.bees ? keep(view.bees, news.bees, (bee) => bee.id) : view.bees,
    me: news.me && !same(view.me, news.me) ? news.me : view.me,
    hives: sameList(view.hives, news.hives) ? view.hives : news.hives,
  };
  const changed = (["posts", "bees", "me", "online", "hives"] as const).some((key) => next[key] !== view[key]);
  return changed ? next : view;
}

/** The view with you on another cell. */
export function withSeat(view: MapView, post: string | null): MapView {
  return mergeView(view, {
    me: { ...view.me, post },
    bees: view.bees.map((bee) => (bee.id === view.me.id ? { ...bee, post } : bee)),
  });
}

/** The view with these votes in place of what the server said. */
export function withVotes(view: MapView, votes: ReadonlyMap<string, VoteState>): MapView {
  return mergeView(view, { posts: view.posts.map((post) => ({ ...post, ...votes.get(post._id) })) });
}
