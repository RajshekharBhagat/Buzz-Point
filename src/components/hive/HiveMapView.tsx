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

const noReplay = () => Promise.reject(new Error("This map has no replay"));

const ARROWS: Record<string, Direction> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

/** The map with everything around it. It fills its parent, which must have a height. */
export default function HiveMapView(props: HiveMapViewProps) {
  // another hive starts fresh: its own cells, order and replay
  return <Hive key={props.view.hive?._id ?? "all"} {...props} />;
}

function Hive({ view, isLive, selectedId = null, onMove, onOpen, onVote, onEnter, onLeave, from = null, loadReplay }: HiveMapViewProps) {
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
  const patches = useMemo(() => {
    if (!view.hives) return undefined;
    const own = new Map(view.hives.map((hive) => [hive, [] as string[]]));
    for (const id of received.hottest) own.get(received.posts.get(id)!.hive ?? "")?.push(id);
    return [...own].map(([hive, posts]) => ({ hive, posts }));
  }, [view.hives, received]);
  const now = useClock(view.now);
  const live = useMemo(() => later(received, now), [received, now]);
  const names = useMemo(
    () => new Map([...view.bees.map((b) => [b.id, b.name] as const), [view.me.id, "You"] as const]),
    [view.bees, view.me.id]
  );

  const replay = useReplay({
    load: loadReplay ?? noReplay,
    live,
    nameOf: (id) => names.get(id),
    onActivity: (posts) => map.current?.pulse(posts),
  });
  const { load, pause } = replay;
  const hasReplay = !!loadReplay;
  const moment = replay.moment ?? live;
  const isPast = replay.moment !== null;
  const { order, hold, holdBriefly } = useSteadyOrder(moment, sort, isPast);
  const podium = useMemo(() => order.slice(0, 3), [order]);

  // the bars show how the day went, so load it once the map itself is up
  useEffect(() => {
    if (!hasReplay) return;
    const timer = setTimeout(load, 800);
    return () => clearTimeout(timer);
  }, [load, hasReplay]);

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
  const name = view.hive ? `h/${view.hive.name}` : "All hives";
  // on the map of the hives you only count if you are also inside one of them
  const meHere = view.hive ? !isPast || moment.seats.has(view.me.id) : view.bees.some((bee) => bee.id === view.me.id);
  const status = isLive ? null : "Not updating right now";

  return (
    <div className="pointer-events-none relative isolate flex h-full min-h-[34rem] w-full flex-col overflow-hidden bg-wax text-ink">
      <HiveMap
        ref={map}
        area={area}
        label={
          view.hive
            ? `Map of ${name}. Each cell is a post and each bee is a person. The list of posts has the same information.`
            : "Map of the hives. Each patch is a hive and each cell is one of its posts. The links above lead to the hives, and the list has the posts."
        }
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
        patches={patches}
        from={from}
        onEnter={onEnter}
        onLeave={onLeave}
      />
      <div className="pointer-events-auto relative z-10 flex items-center gap-2 bg-wax px-3 sm:gap-3 py-1.5 sm:px-4">
        {onLeave && (
          <button
            type="button"
            onClick={onLeave}
            className="flex h-11 shrink-0 items-center gap-2 rounded-md border-2 border-ink px-2.5 font-semibold hover:bg-white sm:px-3"
          >
            <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-current max-sm:hidden">
              <path d="M5 0l4 2.3v4.6L5 9.2 1 6.9V2.3zM12 7l3.5 2v4L12 15l-3.5-2V9z" />
            </svg>
            All hives
          </button>
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <h2 className="truncate font-bold">{name}</h2>
          <p className="truncate text-sm">
            {/* the exact number of posts is only known when they all fit */}
            {view.hives ? plural(view.hives.length, "hive") : total > MAP_LIMIT ? `The ${MAP_LIMIT} warmest posts` : plural(total, "post")}
          </p>
        </div>
        {status && <p className="shrink-0 rounded-md border-2 border-ink px-1.5 py-1 text-[13px] font-semibold sm:px-2 sm:text-sm">{status}</p>}
        {(view.hive || moment.online > 0) && (
          <WhoIsHere online={moment.online} me={meHere ? view.me : null} bees={people} titleOf={titleOf} />
        )}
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
            Arrow keys move between posts, Enter opens one, plus and minus zoom, 0 shows the whole map.
          </p>
          <ZoomButtons onZoom={(factor) => map.current?.zoom(factor)} onFit={() => map.current?.fit()} />
        </div>
        <RankedList
          label={view.hive ? "Posts in this hive" : "Posts from all hives"}
          showHives={!view.hive}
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
      {hasReplay ? (
        <ReplayBar
          replay={replay}
          liveLabel={isLive ? "Live" : "Paused"}
          liveNews={liveNews || "Watch the last 24 hours in 20 seconds"}
        />
      ) : (
        <p className="pointer-events-auto relative line-clamp-2 bg-ink px-3 py-3 text-sm text-white sm:px-4">
          {liveNews || "Zoom into a hive to open it. Each cell is a post: votes and replies heat it up, and it cools when people move on."}
        </p>
      )}
      <p aria-live="polite" className="sr-only">
        {at && `${at.title}. ${plural(at.votes, "vote")}, ${plural(at.replies, "reply", "replies")}, ${num(hereNow)} here.`}
      </p>
    </div>
  );
}
