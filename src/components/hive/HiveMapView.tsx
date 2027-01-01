"use client";
import { KeyboardEvent, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { VoteType } from "../../../types/vote";
import { later, liveMoment, MAP_LIMIT, newsBetween } from "@/lib/hive/moment";
import type { Sort } from "@/lib/hive/sorts";
import { num, plural } from "@/lib/hive/words";
import AllHives from "../AllHives";
import HiveMembers from "../HiveMembers";
import JoinButton from "../JoinButton";
import PlaceBar from "../PlaceBar";
import type { Direction } from "./canvas/hex";
import HiveMap, { HiveMapHandle } from "./HiveMap";
import RankedList from "./RankedList";
import type { HiveMapViewProps } from "./types";
import { useClock } from "./useClock";
import { useSteadyOrder } from "./useSteadyOrder";
import WhoIsHere from "./WhoIsHere";
import ZoomButtons from "./ZoomButtons";

const ARROWS: Record<string, Direction> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

/** The map with everything around it. It fills its parent, which must have a height. */
export default function HiveMapView(props: HiveMapViewProps) {
  // another hive starts fresh: its own cells and order
  return <Hive key={props.view.hive?._id ?? "all"} {...props} />;
}

function Hive({ view, isLive, selectedId = null, onMove, onOpen, onVote, onEnter, onLeave, onNear, from = null, empty }: HiveMapViewProps) {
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
  const moment = useMemo(() => later(received, now), [received, now]);
  const names = useMemo(
    () => new Map([...view.bees.map((b) => [b.id, b.name] as const), [view.me.id, "You"] as const]),
    [view.bees, view.me.id]
  );

  const { order, hold, holdBriefly } = useSteadyOrder(moment, sort);
  const podium = useMemo(() => order.slice(0, 3), [order]);

  const before = useRef(received);
  useEffect(() => {
    const news = newsBetween(before.current, received);
    before.current = received;
    if (!news.length) return;
    setLiveNews(news[0].text);
    map.current?.pulse(news.flatMap((n) => n.post ?? []));
  }, [received]);

  useEffect(() => () => clearTimeout(moveTimer.current), []);

  // the rows are memoised, so what they call must stay the same function
  const actions = useRef({ onMove, onOpen, onVote });
  useEffect(() => {
    actions.current = { onMove, onOpen, onVote };
  });
  const open = useCallback((post: string) => {
    clearTimeout(moveTimer.current);
    actions.current.onMove(post);
    actions.current.onOpen(post);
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
    moveTimer.current = window.setTimeout(() => actions.current.onMove(next), 500);
  }

  const titleOf = (id: string) => moment.posts.get(id)?.title;
  const at = cursor ? moment.posts.get(cursor) : undefined;
  const hereNow = at ? [...moment.seats.values()].filter((post) => post === at.id).length : 0;
  const total = moment.posts.size;
  const name = view.hive ? `h/${view.hive.name}` : "All hives";
  // on the map of the hives you only count if you are also inside one of them
  const meHere = !!view.hive || view.bees.some((bee) => bee.id === view.me.id);
  const status = isLive ? null : "Not updating right now";

  return (
    <div className="pointer-events-none relative isolate flex h-full w-full flex-col overflow-hidden bg-wax text-ink">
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
        onHover={setPointed}
        onPick={(post) => post && open(post)}
        patches={patches}
        from={from}
        onEnter={onEnter}
        onLeave={onLeave}
        onNear={onNear}
      />
      <PlaceBar
        title={name}
        className="pointer-events-auto relative z-10"
        before={onLeave && <AllHives onClick={onLeave} />}
        after={
          <>
            {status && <p className="shrink-0 rounded-md border-2 border-ink px-1.5 py-1 text-[13px] font-semibold sm:px-2 sm:text-sm">{status}</p>}
            {(view.hive || moment.online > 0) && (
              <WhoIsHere online={moment.online} me={meHere ? view.me : null} bees={view.bees} titleOf={titleOf} />
            )}
            {view.hive && (
              <span className="max-sm:hidden">
                <JoinButton hiveId={view.hive._id} hiveName={view.hive.name} />
              </span>
            )}
          </>
        }
      >
        {view.hive && (
          <span className="max-sm:hidden">
            <HiveMembers hiveName={view.hive.name} showOnline={false} />,{" "}
          </span>
        )}
        {/* the exact number of posts is only known when they all fit */}
        {view.hives ? `${plural(view.hives.length, "hive")}, zoom into one to open it` : total > MAP_LIMIT ? `the ${MAP_LIMIT} warmest posts` : plural(total, "post")}
      </PlaceBar>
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
          {empty && <div className="pointer-events-none absolute inset-0 grid place-items-center px-4">{empty}</div>}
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
          isOpen={sheetOpen}
          onToggle={() => setSheetOpen(!sheetOpen)}
          onHighlight={setPointed}
          onOpen={open}
          onVote={vote}
        />
      </div>
      <p aria-live="polite" className="sr-only">
        {at ? `${at.title}. ${plural(at.score, "vote")}, ${plural(at.replies, "reply", "replies")}, ${num(hereNow)} here.` : liveNews}
      </p>
    </div>
  );
}
