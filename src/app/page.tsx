import { Suspense } from "react";
import Link from "next/link";
import HeatLegend from "@/components/HeatLegend";
import LiveHiveMap from "@/components/hive/LiveHiveMap";
import HiveLinks from "@/components/HiveLinks";
import PostFeed from "@/components/PostFeed";
import PostSkeleton from "@/components/PostSkeleton";
import TopHives from "@/components/TopHives";
import { buttonVariants } from "@/components/ui/button";
import ViewSwitch from "@/components/ViewSwitch";
import { cn } from "@/lib/utils";

interface PageProps {
  searchParams: Promise<{ view?: string | string[] }>;
}

const Switch = ({ isMap }: { isMap: boolean }) => (
  <ViewSwitch
    className={cn("shrink-0", isMap ? "bg-tint" : "w-fit bg-white")}
    views={[
      { label: "Map", href: "/", isCurrent: isMap },
      { label: "List", href: "/?view=list", isCurrent: !isMap },
    ]}
  />
);

export default async function Home({ searchParams }: PageProps) {
  if ((await searchParams).view !== "list") {
    return (
      <div className="flex h-[calc(100dvh-3.5rem)] min-h-[38rem] flex-col">
        <header className="flex items-center gap-2 bg-white px-3 py-1.5 sm:gap-3 sm:px-4">
          <h1 className="sr-only">See what&apos;s buzzing</h1>
          <Switch isMap />
          <HiveLinks />
          <Link href="/h/create" className={buttonVariants({ className: "h-12 max-sm:hidden" })}>
            Start a hive
          </Link>
        </header>
        <div className="min-h-0 flex-1">
          <LiveHiveMap hiveName={null} />
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-5 px-3 py-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:py-8">
      <div className="lg:col-span-2">
        <h1 className="font-pixel text-[38px] leading-[0.95] sm:text-[60px]">See what&apos;s buzzing</h1>
        <p className="mb-5 mt-3 max-w-[58ch] text-lg">
          The same posts as on the map, hottest first. Votes and replies heat a post up, and it cools when people move on.
        </p>
        <Switch isMap={false} />
      </div>
      <aside aria-label="Hives" className="grid h-fit gap-4 lg:sticky lg:top-[72px] lg:order-last">
        <TopHives />
        <Link href="/h/create" className={buttonVariants({ variant: "secondary", className: "max-lg:hidden" })}>
          Start a hive
        </Link>
        <div className="hidden rounded-lg bg-white p-5 lg:block">
          <HeatLegend />
        </div>
      </aside>
      <div className="min-w-0">
        {/* the list reads its order from the address, which is not known at build time */}
        <Suspense fallback={<PostSkeleton rows={3} />}>
          <PostFeed type="feed" />
        </Suspense>
      </div>
    </div>
  );
}
