import { Suspense } from "react";
import Link from "next/link";
import HeatLegend from "@/components/HeatLegend";
import PostFeed from "@/components/PostFeed";
import PostSkeleton from "@/components/PostSkeleton";
import TopHives from "@/components/TopHives";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-5 px-3 py-5 sm:px-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:py-8">
      <div className="lg:col-span-2">
        <h1 className="font-pixel text-[38px] leading-[0.95] sm:text-[60px]">See what&apos;s buzzing</h1>
        <p className="mt-3 max-w-[58ch] text-lg">
          Every post is a cell. Votes and replies heat it up, and it cools when people move on.
        </p>
        <Link href="/demo" className={buttonVariants({ className: "mt-5 h-12 px-6 text-base" })}>
          Open the demo hive
        </Link>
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
