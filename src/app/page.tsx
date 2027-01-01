import { Suspense } from "react";
import Link from "next/link";
import BesideList from "@/components/BesideList";
import HeatLegend from "@/components/HeatLegend";
import LiveHiveMap from "@/components/hive/LiveHiveMap";
import HiveLinks from "@/components/HiveLinks";
import PlaceBar from "@/components/PlaceBar";
import PostFeed from "@/components/PostFeed";
import PostSkeleton from "@/components/PostSkeleton";
import Toolbar from "@/components/Toolbar";
import TopHives from "@/components/TopHives";
import { buttonVariants } from "@/components/ui/button";

interface PageProps {
  searchParams: Promise<{ view?: string | string[] }>;
}

export default async function Home({ searchParams }: PageProps) {
  const isMap = (await searchParams).view !== "list";
  return (
    <div className={isMap ? "flex h-[calc(100dvh-3.5rem)] min-h-[38rem] flex-col" : undefined}>
      <Toolbar
        views={[
          { label: "Map", href: "/", isCurrent: isMap },
          { label: "List", href: "/?view=list", isCurrent: !isMap },
        ]}
      >
        <HiveLinks asMap={isMap} />
        <Link href="/h/create" className={buttonVariants({ className: "h-12 max-sm:hidden" })}>
          Start a hive
        </Link>
      </Toolbar>
      {isMap ? (
        <div className="min-h-0 flex-1">
          <LiveHiveMap hiveName={null} />
        </div>
      ) : (
        <>
          <PlaceBar title="All hives">The posts of every hive</PlaceBar>
          <BesideList
            label="Hives"
            panel={
              <div className="grid gap-4">
                <TopHives />
                <div className="rounded-lg bg-white p-5">
                  <HeatLegend />
                </div>
              </div>
            }
          >
            {/* the list reads its order from the address, which is not known at build time */}
            <Suspense fallback={<PostSkeleton rows={3} />}>
              <PostFeed type="feed" />
            </Suspense>
          </BesideList>
        </>
      )}
    </div>
  );
}
