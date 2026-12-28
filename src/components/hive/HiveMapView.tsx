"use client";
import { KeyboardEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { VoteType } from "../../../types/vote";
import { later, liveMoment, MAP_LIMIT, newsBetween } from "@/lib/hive/moment";
import type { Sort } from "@/lib/hive/sorts";
import { num, plural } from "@/lib/hive/words";
import type { Direction } from "./canvas/hex";
import HiveMap, { HiveMapHandle } from "./HiveMap";
import RankedList from "./RankedList";
import ReplayBar from "./ReplayBar";
import type { HiveMapViewProps } from "./types";
import { useClock } from "./useClock";
import { useReplay } from "./useReplay";
import { useSteadyOrder } from "./useSteadyOrder";
import WhoIsHere from "./WhoIsHere";
import ZoomButtons from "./ZoomButtons";

const ARROWS: Record<string, Direction> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

/** The map with everything around it. It fills its parent, which must have a height. */
export default function HiveMapView(props: HiveMapViewProps) {
  // another hive starts fresh: its own cells, order and replay
  return <Hive key={props.view.hive._id} {...props} />;
}

function Hive({ view, isLive, isSample = false, selectedId = null, onMove, onOpen, onVote, loadReplay }: HiveMapViewProps) {
  const map = useRef<HiveMapHandle>(null);
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const hint = useId();
  const [sort, setSort] = useState<Sort>("hot");
  const [pointed, setPointed] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [liveNews, setLiveNews] = useState("");
  const moveTimer = useRef(0);

  const received = useMemo(() => liveMoment(view), [view]);
  const now = useClock(view.now);
  const live = useMemo(() => later(received, now), [received, now]);
  const names = useMemo(
    () => new Map([...view.bees.map((b) => [b.id, b.name] as const), [view.me.id, "You"] as const]),
    [view.bees, view.me.id]
  );

  const replay = useReplay({
    load: loadReplay,
    live,
    nameOf: (id) => names.get(id),
    onActivity: (posts) => map.current?.pulse(posts),
  });
  const { load, pause } = replay;
  const moment = replay.moment ?? live;
  const isPast = replay.moment !== null;
  const { order, hold, holdBriefly } = useSteadyOrder(moment, sort, isPast);
  const podium = useMemo(() => order.slice(0, 3), [order]);

  // the bars show how the day went, so load it once the map itself is up
  useEffect(() => {
    const timer = setTimeout(load, 800);
    return () => clearTimeout(timer);
  }, [load]);

  const before = useRef(received);
  useEffect(() => {
    const news = newsBetween(before.current, received);
    before.current = received;
    if (!news.length || isPast) return;
    setLiveNews(news[0].text);
    map.current?.pulse(news.flatMap((n) => n.post ?? []));
  }, [received, isPast]);

  useEffect(() => () => clearTimeout(moveTimer.current), []);

  // the rows are memoised, so what they call must stay the same function
  const actions = useRef({ onMove, onOpen, onVote, isPast, pause });
  useEffect(() => {
    actions.current = { onMove, onOpen, onVote, isPast, pause };
  });
  const open = useCallback((post: string) => {
    const now = actions.current;
    clearTimeout(moveTimer.current);
    if (now.isPast) now.pause();
    else now.onMove(post);
    now.onOpen(post);
  }, []);
  const vote = useCallback((post: string, type: VoteType) => actions.current.onVote(post, type), []);

  function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+" || e.key === "=") return map.current?.zoom(1.35);
    if (e.key === "-") return map.current?.zoom(1 / 1.35);
    if (e.key === "0") return map.current?.fit();
    const current = [cursor, selectedId, view.me.post, moment.hottest[0]].find((id) => id && map.current?.isOnMap(id));
    if (!current) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return open(current);
    }
    const direction = ARROWS[e.key];
    if (!direction) return;
    e.preventDefault();
    // the first press shows where you are
    const next = cursor === null ? current : (map.current?.next(current, direction) ?? current);
    setCursor(next);
    map.current?.reveal(next);
    clearTimeout(moveTimer.current);
    // your bee follows once you stop, so passing by does not count as a visit
    if (!isPast) moveTimer.current = window.setTimeout(() => actions.current.onMove(next), 500);
  }

  const titleOf = (id: string) => moment.posts.get(id)?.title;
  const at = cursor ? moment.posts.get(cursor) : undefined;
  const hereNow = at ? [...moment.seats.values()].filter((post) => post === at.id).length : 0;
  const people = useMemo(
    () => (isPast ? view.bees.filter((b) => moment.seats.has(b.id)).map((b) => ({ ...b, post: moment.seats.get(b.id)! })) : view.bees),
    [isPast, view.bees, moment]
  );
  const total = moment.posts.size;
  const status = isSample ? "Sample activity" : isLive ? null : "Not updating right now";

  return (
    <div className="pointer-events-none relative isolate flex h-full min-h-[34rem] w-full flex-col overflow-hidden bg-wax text-ink">
      <HiveMap
        ref={map}
        area={area}
        label={`Map of h/${view.hive.name}. Each cell is a post and each bee is a person. The list of posts has the same information.`}
        moment={moment}
        me={view.me.id}
        names={names}
        podium={podium}
        selected={selectedId}
        highlighted={pointed ?? cursor}
        fast={replay.playing}
        whole={isPast}
        onHover={setPointed}
        onPick={(post) => post && open(post)}
      />
      <div className="pointer-events-auto relative z-10 flex items-center gap-2 bg-wax px-3 sm:gap-3 py-1.5 sm:px-4">
        <div className="min-w-0 flex-1 leading-tight">
          <h2 className="truncate font-bold">h/{view.hive.name}</h2>
          <p className="truncate text-sm">
            {total > MAP_LIMIT && <span className="max-sm:hidden">The {MAP_LIMIT} warmest of </span>}
            {plural(total, "post")}
          </p>
        </div>
        {status && <p className="shrink-0 rounded-md border-2 border-ink px-1.5 py-1 text-[13px] font-semibold sm:px-2 sm:text-sm">{status}</p>}
        <WhoIsHere online={moment.online} me={isPast && !moment.seats.has(view.me.id) ? null : view.me} bees={people} titleOf={titleOf} />
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative min-h-0 min-w-0 flex-1">
          <div
            ref={setArea}
            role="application"
            tabIndex={0}
            aria-label="Move around the map"
            aria-describedby={hint}
            onKeyDown={onKeyDown}
            onBlur={() => setCursor(null)}
            className="pointer-events-auto absolute inset-0 cursor-grab touch-none select-none focus-visible:-outline-offset-4"
          />
          <p id={hint} className="sr-only">
            Arrow keys move between posts, Enter opens one, plus and minus zoom, 0 shows the whole hive.
          </p>
          <ZoomButtons onZoom={(factor) => map.current?.zoom(factor)} onFit={() => map.current?.fit()} />
        </div>
        <RankedList
          moment={moment}
          order={order}
          sort={sort}
          onSort={setSort}
          hold={hold}
          holdBriefly={holdBriefly}
          highlighted={pointed ?? selectedId}
          canVote={!isPast}
          isOpen={sheetOpen}
          onToggle={() => setSheetOpen(!sheetOpen)}
          onHighlight={setPointed}
          onOpen={open}
          onVote={vote}
        />
      </div>
      <ReplayBar
        replay={replay}
        liveLabel={isSample ? "Now" : isLive ? "Live" : "Paused"}
        liveNews={liveNews || "Watch the last 24 hours in 20 seconds"}
      />
      <p aria-live="polite" className="sr-only">
        {at && `${at.title}. ${plural(at.votes, "vote")}, ${plural(at.replies, "reply", "replies")}, ${num(hereNow)} here.`}
      </p>
    </div>
  );
}
