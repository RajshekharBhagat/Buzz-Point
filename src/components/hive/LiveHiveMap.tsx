"use client";
import { loadMapAhead, useHiveMap } from "@/hooks/useHiveMap";
import { hivePath, postPath } from "@/lib/paths";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import AllHives from "../AllHives";
import PlaceBar from "../PlaceBar";
import { buttonVariants } from "../ui/button";
import HiveMapView from "./HiveMapView";

/** The map that was left by zooming: a hive, or "" for the map of the hives. The next map goes on from there. */
let left: string | null = null;

// moving the mouse across a hive is not yet a wish to go there
const NEAR_MS = 80;

const MAP = "?view=map";
/**
 * Plain "/" cannot be loaded ahead once it was visited: the router keeps its old copy, and then asks again on the way.
 * So the map of the hives is opened with MAP too, which is taken off the address afterwards.
 */
const mapPath = (hive: string) => (hive ? hivePath(hive) : "/") + MAP;

/**
 * The live map of one hive, or of all hives when `hiveName` is null.
 * In a hive, opening a cell changes the address and the post panel follows it.
 * From the map of the hives, a cell leads to the post's own page.
 */
export default function LiveHiveMap({ hiveName }: { hiveName: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const openId = pathname.match(/\/post\/([a-f\d]{24})/i)?.[1] ?? null;
  const { view, isLive, error, move, vote } = useHiveMap(hiveName, openId);
  const posts = view?.posts;
  const [from] = useState(left);
  useEffect(() => {
    left = null;
    if (hiveName === null && window.location.search === MAP) window.history.replaceState(null, "", "/");
  }, [hiveName]);

  const queryClient = useQueryClient();
  const nearTimer = useRef(0);
  const near = useCallback(
    (map: string) => {
      clearTimeout(nearTimer.current);
      nearTimer.current = window.setTimeout(() => {
        router.prefetch(mapPath(map));
        void loadMapAhead(queryClient, map || null);
      }, NEAR_MS);
    },
    [router, queryClient]
  );
  useEffect(() => () => clearTimeout(nearTimer.current), []);
  // from a hive there is only one way out
  const isOpen = view !== undefined;
  useEffect(() => {
    if (isOpen && hiveName !== null) near("");
  }, [isOpen, hiveName, near]);

  const enter = useCallback(
    (hive: string) => {
      left = "";
      router.push(mapPath(hive));
    },
    [router]
  );
  const leave = useCallback(() => {
    left = hiveName;
    router.push(mapPath(""));
  }, [router, hiveName]);

  const open = useCallback(
    (postId: string) => {
      if (hiveName === null) {
        const hive = posts?.find((post) => post._id === postId)?.hive;
        if (hive) router.push(postPath(hive, postId));
        return;
      }
      const path = `${postPath(hiveName, postId)}${MAP}`;
      // one step back always closes the post, however many were opened
      if (openId) router.replace(path, { scroll: false });
      else router.push(path, { scroll: false });
    },
    [router, hiveName, openId, posts]
  );

  const isWorld = hiveName === null;
  if (!view) {
    return (
      <div className="flex h-full flex-col">
        <PlaceBar title={isWorld ? "All hives" : `h/${hiveName}`} before={!isWorld && <AllHives onClick={leave} />}>
          {error ? "Not open" : "Opening"}
        </PlaceBar>
        <div className="grid flex-1 place-content-center px-6 text-center text-lg">
          <p role="status" className="rounded-lg bg-white px-5 py-3">{error ?? "Opening the map"}</p>
        </div>
      </div>
    );
  }
  const isEmpty = !view.posts.length && !view.hives?.length;
  return (
    <div className="relative h-full">
      <HiveMapView
        view={view}
        isLive={isLive}
        selectedId={openId}
        onMove={move}
        onOpen={open}
        onVote={vote}
        onEnter={hiveName === null ? enter : undefined}
        onLeave={hiveName === null ? undefined : leave}
        onNear={near}
        from={from}
        empty={
          isEmpty && (
            <div className="grid justify-items-center gap-3 rounded-lg bg-white p-5 text-center sm:p-7">
              <h2 className="font-pixel text-[28px] leading-none">{isWorld ? "No hives yet" : "No posts here yet"}</h2>
              <p>{isWorld ? "The first hive can be yours." : "The first post becomes the first cell."}</p>
              <Link href={isWorld ? "/h/create" : `${hivePath(hiveName)}/submit`} className={buttonVariants({ className: "pointer-events-auto" })}>
                {isWorld ? "Start a hive" : "Write the first post"}
              </Link>
            </div>
          )
        }
      />
      {error && (
        <p role="alert" className="absolute left-4 top-20 rounded-md bg-ink px-4 py-3 text-sm text-white">
          {error}
        </p>
      )}
    </div>
  );
}
