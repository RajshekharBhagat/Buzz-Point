import { addHeat, removeHeat, WEIGHT } from "./heat";

export type HiveEvent = {
  at: number;
  kind: "post" | "vote" | "unvote" | "reply" | "move" | "chat";
  actor: string;
  /** null on a move means the member left */
  post?: string | null;
  /** on "unvote": when the withdrawn vote was counted */
  since?: number;
  /** on "move": this person was here recently, so the visit adds no heat */
  again?: boolean;
};

export type PostState = { hotKey: number; votes: number; replies: number };

export type HiveState = {
  at: number;
  posts: Map<string, PostState>;
  /** which post each member is looking at */
  seats: Map<string, string>;
  chats: number;
};

export const emptyState = (at: number): HiveState => ({ at, posts: new Map(), seats: new Map(), chats: 0 });

const copy = (s: HiveState): HiveState => ({
  ...s,
  posts: new Map([...s.posts].map(([id, p]) => [id, { ...p }])),
  seats: new Map(s.seats),
});

function apply(state: HiveState, e: HiveEvent) {
  if (e.kind === "chat") {
    state.chats++;
    return;
  }
  if (e.kind === "move") {
    if (e.post) state.seats.set(e.actor, e.post);
    else state.seats.delete(e.actor);
  }
  if (!e.post) return;
  if (e.kind === "post") {
    state.posts.set(e.post, { hotKey: addHeat(null, WEIGHT.post, e.at), votes: 0, replies: 0 });
    return;
  }
  const post = state.posts.get(e.post);
  if (!post) return; // deleted since
  if (e.kind === "unvote") {
    post.votes--;
    post.hotKey = removeHeat(post.hotKey, WEIGHT.vote, e.since ?? e.at);
    return;
  }
  if (e.kind === "vote") post.votes++;
  if (e.kind === "reply") post.replies++;
  if (!e.again) post.hotKey = addHeat(post.hotKey, WEIGHT[e.kind], e.at);
}

/**
 * Shows the hive at any moment between start.at and the last event.
 * A copy is kept every `everyMs`, so a jump replays a short stretch, never the whole day.
 */
export function createReplay(start: HiveState, events: HiveEvent[], everyMs = 60 * 60 * 1000) {
  const log = [...events].sort((a, b) => a.at - b.at);
  const snapshots: { state: HiveState; next: number }[] = [];
  let state = copy(start);
  let next = 0;

  const run = (to: number) => {
    while (next < log.length && log[next].at <= to) apply(state, log[next++]);
    state.at = to;
  };

  const end = log.length ? log[log.length - 1].at : start.at;
  for (let at = start.at; at <= end; at += everyMs) {
    run(at);
    snapshots.push({ state: copy(state), next });
  }
  if (!snapshots.length) snapshots.push({ state: copy(state), next });

  return {
    /** The returned state is reused by the next call. Read it, do not keep it. */
    at(moment: number): HiveState {
      const to = Math.max(moment, start.at);
      const nearest = Math.min(Math.floor((to - start.at) / everyMs), snapshots.length - 1);
      // go back to a snapshot when moving backwards, or when one is closer than where we are
      if (to < state.at || snapshots[nearest].next > next) {
        state = copy(snapshots[nearest].state);
        next = snapshots[nearest].next;
      }
      run(to);
      return state;
    },
  };
}
