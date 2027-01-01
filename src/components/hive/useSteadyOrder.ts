import { useCallback, useEffect, useRef, useState } from "react";
import { Moment, rankPosts } from "@/lib/hive/moment";
import type { Sort } from "@/lib/hive/sorts";

const TOUCH_MS = 4000;

/**
 * The ranked post ids. The order holds still while someone points at the list,
 * has the keyboard in it or has just scrolled it, so rows never move under a click.
 */
export function useSteadyOrder(moment: Moment, sort: Sort) {
  const [order, setOrder] = useState(() => rankPosts(moment.posts, sort));
  const [holding, setHolding] = useState(false);
  const shownSort = useRef(sort);
  const release = useRef(0);

  useEffect(() => {
    if (shownSort.current === sort && holding) return;
    shownSort.current = sort;
    const next = rankPosts(moment.posts, sort);
    setOrder((now) => (now.length === next.length && now.every((id, i) => id === next[i]) ? now : next));
  }, [moment, sort, holding]);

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
