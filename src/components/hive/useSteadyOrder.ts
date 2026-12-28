import { useCallback, useEffect, useRef, useState } from "react";
import { Moment, rankPosts } from "@/lib/hive/moment";
import type { Sort } from "@/lib/hive/sorts";

const TOUCH_MS = 4000;

/**
 * The ranked post ids. The order holds still while someone points at the list,
 * has the keyboard in it or has just scrolled it, so rows never move under a click.
 */
export function useSteadyOrder(moment: Moment, sort: Sort, isPast: boolean) {
  const [order, setOrder] = useState(() => rankPosts(moment.posts, sort));
  const [holding, setHolding] = useState(false);
  const shownSort = useRef(sort);
  const changedAt = useRef(0);
  const release = useRef(0);

  useEffect(() => {
    const sameSort = shownSort.current === sort;
    if (sameSort && holding) return;
    const apply = () => {
      shownSort.current = sort;
      changedAt.current = performance.now();
      const next = rankPosts(moment.posts, sort);
      setOrder((now) => (now.length === next.length && now.every((id, i) => id === next[i]) ? now : next));
    };
    // in a replay, rows that move ten times a second cannot be read
    const wait = sameSort && isPast ? changedAt.current + 400 - performance.now() : 0;
    if (wait <= 0) return apply();
    const timer = setTimeout(apply, wait);
    return () => clearTimeout(timer);
  }, [moment, sort, holding, isPast]);

  useEffect(() => () => clearTimeout(release.current), []);

  const hold = useCallback((on: boolean) => {
    clearTimeout(release.current);
    setHolding(on);
  }, []);
  /** For touch, where nothing says that the finger's owner stopped reading. */
  const holdBriefly = useCallback(() => {
    clearTimeout(release.current);
    setHolding(true);
    release.current = window.setTimeout(() => setHolding(false), TOUCH_MS);
  }, []);

  return { order, hold, holdBriefly };
}
