"use client";
import { useHiveMap } from "@/hooks/useHiveMap";
import { postPath } from "@/lib/paths";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import HiveMapView from "./HiveMapView";

const DemoLink = () => (
  <Link href="/demo" className="flex h-11 items-center rounded-md bg-ink px-5 text-base font-semibold text-white">
    Open the demo hive
  </Link>
);

/** The map of a real hive. Opening a cell changes the address, and the post panel follows it. */
export default function LiveHiveMap({ hiveName }: { hiveName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const openId = pathname.match(/\/post\/([a-f\d]{24})/i)?.[1] ?? null;
  const { view, isLive, error, move, vote, loadReplay } = useHiveMap(hiveName, openId);

  const open = useCallback(
    (postId: string) => {
      const path = `${postPath(hiveName, postId)}?view=map`;
      // one step back always closes the post, however many were opened
      if (openId) router.replace(path, { scroll: false });
      else router.push(path, { scroll: false });
    },
    [router, hiveName, openId]
  );

  if (!view) {
    return (
      <div className="grid h-full place-content-center justify-items-center gap-4 px-6 text-center text-lg">
        <p role="status">{error ?? "Opening the hive"}</p>
        {error && <DemoLink />}
      </div>
    );
  }
  if (!view.posts.length) {
    return (
      <div className="grid h-full place-content-center justify-items-center gap-4 px-6 text-center">
        <h2 className="font-pixel text-3xl">No posts here yet</h2>
        <p>The first post becomes the first cell. To see a full one, open the demo hive.</p>
        <DemoLink />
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
        loadReplay={loadReplay}
      />
      {error && (
        <p role="alert" className="absolute left-4 top-20 rounded-md bg-ink px-4 py-3 text-sm text-white">
          {error}
        </p>
      )}
    </div>
  );
}
