import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReplayData } from "../../../types/hive-map";
import { activityBars, describe, firstAfter, Moment, pastMoments, replayStart } from "@/lib/hive/moment";
import { createReplay } from "@/lib/hive/replay";

const PLAY_MS = 20_000;
// the canvas moves at full speed; the hive behind it moves on ten times a second
const STEP_MS = 100;
const FRESH_MS = 60_000;

type Loaded = {
  data: ReplayData;
  replay: ReturnType<typeof createReplay>;
  toMoment: ReturnType<typeof pastMoments>;
};

type Options = {
  load(): Promise<ReplayData>;
  live: Moment;
  nameOf(id: string): string | undefined;
  /** posts something just happened to while playing */
  onActivity(posts: string[]): void;
};

/** The last 24 hours. `moment` is null while the hive is live. */
export function useReplay(options: Options) {
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");
  const [playing, setPlaying] = useState(false);
  const [moment, setMoment] = useState<Moment | null>(null);
  const [news, setNews] = useState("");
  const position = useRef<number | null>(null);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const data = await latest.current.load();
      const next = {
        data,
        replay: createReplay(replayStart(data), data.events),
        toMoment: pastMoments(data, latest.current.live),
      };
      setLoaded(next);
      setStatus("idle");
      return next;
    } catch {
      setStatus("failed");
      return null;
    }
  }, []);

  const goLive = useCallback(() => {
    position.current = null;
    setPlaying(false);
    setMoment(null);
    setNews("");
  }, []);

  const show = useCallback(
    ({ data, replay, toMoment }: Loaded, to: number) => {
      if (to >= data.end) return goLive();
      const from = position.current;
      position.current = to;
      setMoment(toMoment(replay.at(to)));

      const next = firstAfter(data.events, to);
      for (let i = next - 1; i >= 0 && i > next - 400; i--) {
        const e = data.events[i];
        const line = describe(e, e.post ? data.titles[e.post] : undefined, latest.current.nameOf(e.actor));
        if (line) {
          setNews(line);
          break;
        }
        if (i === 0) setNews("");
      }
      // rings only while time runs forward, not after a jump
      if (from !== null && to > from && to - from < 30 * 60_000) {
        const posts = new Set<string>();
        for (let i = firstAfter(data.events, from); i < next; i++) {
          const e = data.events[i];
          if (e.post && e.kind !== "move" && e.kind !== "unvote") posts.add(e.post);
        }
        latest.current.onActivity([...posts]);
      }
    },
    [goLive]
  );

  useEffect(() => {
    if (!playing || !loaded) return;
    const speed = (loaded.data.end - loaded.data.start.at) / PLAY_MS;
    let frame = 0;
    let last = performance.now();
    let waited = 0;
    const run = (now: number) => {
      // a page that was hidden goes on where it was
      waited += Math.min(100, Math.max(0, now - last));
      last = now;
      if (waited >= STEP_MS) {
        show(loaded, (position.current ?? loaded.data.start.at) + waited * speed);
        waited = 0;
      }
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [playing, loaded, show]);

  const play = async () => {
    let ready = loaded;
    if (position.current === null) {
      if (!ready || latest.current.live.at - ready.data.end > FRESH_MS) ready = await load();
      if (!ready) return;
      show(ready, ready.data.start.at);
    }
    setPlaying(true);
  };

  const scrub = (to: number) => {
    if (!loaded) return;
    setPlaying(false);
    show(loaded, Math.max(loaded.data.start.at, to));
  };

  const range = loaded && { from: loaded.data.start.at, to: loaded.data.end };
  const bars = useMemo(
    () => (loaded ? activityBars(loaded.data.events, loaded.data.start.at, loaded.data.end) : null),
    [loaded]
  );
  return { moment, playing, status, news, bars, range, load, play, pause: () => setPlaying(false), scrub, goLive };
}
