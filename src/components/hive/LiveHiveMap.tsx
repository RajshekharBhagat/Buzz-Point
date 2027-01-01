"use client";
import { useHiveMap } from "@/hooks/useHiveMap";
import { hivePath, postPath } from "@/lib/paths";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { buttonVariants } from "../ui/button";
import HiveMapView from "./HiveMapView";

/** The map that was left by zooming: a hive, or "" for the map of the hives. The next map goes on from there. */
let left: string | null = null;

/**
 * The live map of one hive, or of all hives when `hiveName` is null.
 * In a hive, opening a cell changes the address and the post panel follows it.
 * From the map of the hives, a cell leads to the post's own page.
 */
export default function LiveHiveMap({ hiveName }: { hiveName: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const openId = pathname.match(/\/post\/([a-f\d]{24})/i)?.[1] ?? null;
  const { view, isLive, error, move, vote, loadReplay } = useHiveMap(hiveName, openId);
  const posts = view?.posts;
  const [from] = useState(left);
  useEffect(() => {
    left = null;
  }, []);

  const enter = useCallback(
    (hive: string) => {
      left = "";
      router.push(`${hivePath(hive)}?view=map`);
    },
    [router]
  );
  const leave = useCallback(() => {
    left = hiveName;
    router.push("/");
  }, [router, hiveName]);

  const open = useCallback(
    (postId: string) => {
      if (hiveName === null) {
        const hive = posts?.find((post) => post._id === postId)?.hive;
        if (hive) router.push(postPath(hive, postId));
        return;
      }
      const path = `${postPath(hiveName, postId)}?view=map`;
      // one step back always closes the post, however many were opened
      if (openId) router.replace(path, { scroll: false });
      else router.push(path, { scroll: false });
    },
    [router, hiveName, openId, posts]
  );

  if (!view) {
    return (
      <div className="grid h-full place-content-center px-6 text-center text-lg">
        <p role="status">{error ?? "Opening the map"}</p>
      </div>
    );
  }
  if (!view.posts.length && !view.hives?.length) {
    return (
      <div className="grid h-full place-content-center justify-items-center gap-4 px-6 text-center">
        <h2 className="font-pixel text-3xl">No posts here yet</h2>
        <p>The first post becomes the first cell.</p>
        <Link href={hiveName === null ? "/h/create" : `${hivePath(hiveName)}/submit`} className={buttonVariants()}>
          {hiveName === null ? "Start a hive" : "Write the first post"}
        </Link>
      </div>
    );
  }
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
        from={from}
        loadReplay={hiveName === null ? undefined : loadReplay}
      />
      {error && (
        <p role="alert" className="absolute left-4 top-20 rounded-md bg-ink px-4 py-3 text-sm text-white">
          {error}
        </p>
      )}
    </div>
  );
}
