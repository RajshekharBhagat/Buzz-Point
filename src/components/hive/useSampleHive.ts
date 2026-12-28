import { useCallback, useEffect, useMemo, useState } from "react";
import type { MapView } from "../../../types/hive-map";
import type { VoteType } from "../../../types/vote";
import { addHeat, WEIGHT } from "@/lib/hive/heat";
import { replayStart } from "@/lib/hive/moment";
import { createReplay } from "@/lib/hive/replay";
import { createSample, SamplePost } from "@/lib/hive/sample";

/** What a visitor did in the sample hive. It stays in their browser. */
type Mine = {
  post: string | null | undefined;
  votes: Map<string, { type: VoteType; at: number }>;
  sealed: (SamplePost & { _id: string })[];
};
const nothing = (): Mine => ({ post: undefined, votes: new Map(), sealed: [] });

function withMine(view: MapView, mine: Mine): MapView {
  const me = mine.post === undefined ? view.me : { ...view.me, post: mine.post };
  if (!mine.votes.size && !mine.sealed.length) return { ...view, me };
  const sealed = mine.sealed.map(({ _id, title, author, createdAt }) => ({
    _id,
    title,
    author,
    hotKey: addHeat(null, WEIGHT.post, createdAt),
    upVotes: 0,
    downVotes: 0,
    userVote: null,
    replyCount: 0,
    createdAt: new Date(createdAt).toISOString(),
  }));
  const posts = [...view.posts, ...sealed].map((p) => {
    const vote = mine.votes.get(p._id);
    if (!vote) return p;
    const up = vote.type === "upVote";
    return {
      ...p,
      userVote: vote.type,
      upVotes: p.upVotes + (up ? 1 : 0),
      downVotes: p.downVotes + (up ? 0 : 1),
      hotKey: up ? addHeat(p.hotKey, WEIGHT.vote, vote.at) : p.hotKey,
    };
  });
  posts.sort((a, b) => b.hotKey - a.hotKey);
  return { ...view, me, posts };
}

/** Everything HiveMapView needs, from made-up activity and without a server. Use it with isSample. */
export function useSampleHive(now: number, busy = false) {
  const sample = useMemo(() => createSample(now, busy), [now, busy]);
  const [base, setBase] = useState(sample.view);
  const [mine, setMine] = useState<Mine>(nothing);
  const [shown, setShown] = useState(sample);
  if (shown !== sample) {
    setShown(sample);
    setBase(sample.view);
    setMine(nothing);
  }

  useEffect(() => {
    const { replay, later, viewAt } = sample;
    const day = createReplay(replayStart(replay), [...replay.events, ...later]);
    const opened = performance.now();
    let last = now;
    let next = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const at = now + performance.now() - opened;
      const from = next;
      while (next < later.length && later[next].at <= at) next++;
      if (next === from && at - last < 60_000) return;
      last = at;
      setBase(viewAt(day.at(at)));
    }, 1000);
    return () => clearInterval(timer);
  }, [sample, now]);

  const onMove = useCallback((post: string | null) => setMine((m) => ({ ...m, post })), []);
  const onVote = useCallback((post: string, type: VoteType) => {
    setMine((m) => {
      const votes = new Map(m.votes);
      if (votes.get(post)?.type === type) votes.delete(post);
      else votes.set(post, { type, at: Date.now() });
      return { ...m, votes };
    });
  }, []);
  /** Makes a post out of chat messages. Returns its id. */
  const seal = useCallback((title: string, text: string) => {
    const createdAt = Date.now();
    const _id = `ffffff09${createdAt.toString(16).padStart(16, "0")}`;
    setMine((m) => ({ ...m, sealed: [...m.sealed, { _id, title, author: "You", createdAt, text, replies: [] }] }));
    return _id;
  }, []);
  const loadReplay = useCallback(async () => sample.replay, [sample]);
  const view = useMemo(() => withMine(base, mine), [base, mine]);
  const posts = useMemo(
    () => new Map<string, SamplePost>([...sample.posts, ...mine.sealed.map((p) => [p._id, p] as const)]),
    [sample, mine.sealed]
  );
  return { view, onMove, onVote, loadReplay, seal, posts };
}
