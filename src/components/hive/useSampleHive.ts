import { useCallback, useEffect, useMemo, useState } from "react";
import type { MapView } from "../../../types/hive-map";
import type { VoteType } from "../../../types/vote";
import { addHeat, WEIGHT } from "@/lib/hive/heat";
import { replayStart } from "@/lib/hive/moment";
import { createReplay } from "@/lib/hive/replay";
import { createSample } from "@/lib/hive/sample";

/** What a visitor did in the sample hive. It stays in their browser. */
type Mine = { post: string | null | undefined; votes: Map<string, { type: VoteType; at: number }> };

function withMine(view: MapView, mine: Mine): MapView {
  const me = mine.post === undefined ? view.me : { ...view.me, post: mine.post };
  if (!mine.votes.size) return { ...view, me };
  const posts = view.posts.map((p) => {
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
  return { ...view, me, posts };
}

/** Everything HiveMapView needs, from made-up activity and without a server. Use it with isSample. */
export function useSampleHive(now: number, busy = false) {
  const sample = useMemo(() => createSample(now, busy), [now, busy]);
  const [base, setBase] = useState(sample.view);
  const [mine, setMine] = useState<Mine>({ post: undefined, votes: new Map() });
  const [shown, setShown] = useState(sample);
  if (shown !== sample) {
    setShown(sample);
    setBase(sample.view);
    setMine({ post: undefined, votes: new Map() });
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
  const loadReplay = useCallback(async () => sample.replay, [sample]);
  const view = useMemo(() => withMine(base, mine), [base, mine]);
  return { view, onMove, onVote, loadReplay, posts: sample.posts };
}
