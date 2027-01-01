"use client";
import { useEffect } from "react";
import { useIntersection } from "@mantine/hooks";
import { useQueryClient } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { useHasNewPosts, useInfinitePosts } from "@/hooks/use-post";
import { useFeedParams } from "@/hooks/useFeedParams";
import { useNow } from "@/hooks/useNow";
import Notice from "./Notice";
import PostRow from "./PostRow";
import PostSearch from "./PostSearch";
import PostSkeleton from "./PostSkeleton";
import SortTabs from "./SortTabs";
import { Button } from "./ui/button";

interface PostFeedProps {
  type?: "feed" | "hive" | "user-posts" | "saved";
  hiveName?: string;
  username?: string;
}

const EMPTY = {
  feed: ["Nothing here yet", "Join a hive, or write the first post in one."],
  hive: ["An empty hive", "Nobody has posted here yet. The first cell is yours."],
  saved: ["Nothing saved yet", "Open the menu on any post and choose Save to keep it here."],
  "user-posts": ["No posts yet", "When they write something, it shows up here."],
};

const PostFeed = ({ type = "feed", hiveName, username }: PostFeedProps) => {
  const { sort, setSort, q, setQ } = useFeedParams();
  const queryClient = useQueryClient();
  const openPost = usePathname().match(/\/post\/([a-f\d]{24})/)?.[1];
  const now = useNow();
  const isRanked = type === "feed" || type === "hive";
  const feed = useInfinitePosts({ type, hiveName, username, sort, q });
  const { data, isLoading, isFetchingNextPage, hasNextPage, isFetchNextPageError, fetchNextPage } = feed;
  const hasNew = useHasNewPosts({ type, hiveName }, data?.pages[0].loadedAt) && !q;

  // a post that got hotter while you scrolled can arrive twice: show it once
  const posts = [...new Map(data?.pages.flatMap((page) => page.posts).map((post) => [post._id, post])).values()];

  const { ref: end, entry } = useIntersection({ rootMargin: "800px" });
  const nearEnd = entry?.isIntersecting;
  useEffect(() => {
    if (nearEnd && hasNextPage && !isFetchingNextPage && !isFetchNextPageError) fetchNextPage();
  }, [nearEnd, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  const showNew = () => {
    queryClient.resetQueries({ queryKey: ["infinite-posts", type] });
    window.scrollTo({ top: 0 });
  };

  const rows = () => {
    if (isLoading) return <PostSkeleton rows={4} />;
    if (!data) {
      return (
        <Notice title="The posts didn't load" action={<Button onClick={() => feed.refetch()}>Try again</Button>}>
          Check your connection, then try again.
        </Notice>
      );
    }
    if (!posts.length && q) {
      return (
        <Notice title="No match" action={<Button onClick={() => setQ("")}>Clear search</Button>}>
          <p className="[overflow-wrap:anywhere]">No post here has “{q}” in its title.</p>
        </Notice>
      );
    }
    if (!posts.length) return <Notice title={EMPTY[type][0]}>{EMPTY[type][1]}</Notice>;
    return (
      <ol className="grid gap-2.5">
        {posts.map((post, i) => (
          <li key={post._id} className="min-w-0">
            <PostRow
              post={post}
              place={isRanked ? i + 1 : undefined}
              now={now}
              showHive={type !== "hive"}
              isOpen={post._id === openPost}
              replace={!!openPost}
            />
          </li>
        ))}
      </ol>
    );
  };

  return (
    <section aria-label="Posts" aria-busy={isLoading}>
      {isRanked && (
        <div className="mb-2.5 flex flex-col gap-2 rounded-lg bg-white p-2 sm:flex-row">
          <SortTabs value={sort} onChange={setSort} />
          <PostSearch value={q} onChange={setQ} placeholder={hiveName ? `Search h/${hiveName}` : "Search post titles"} />
        </div>
      )}
      <p role="status" className={hasNew || (q && posts.length) ? "mb-3 font-semibold [overflow-wrap:anywhere]" : "sr-only"}>
        {hasNew && (
          <Button variant="secondary" className="w-full" onClick={showNew}>
            New posts. Show them
          </Button>
        )}
        {q && posts.length > 0 && `Posts with “${q}” in the title`}
      </p>
      {rows()}
      <div ref={end} />
      {isFetchingNextPage && <div className="mt-2.5"><PostSkeleton rows={2} /></div>}
      {isFetchNextPageError && (
        <p className="mt-4 text-center">
          <Button variant="outline" onClick={() => fetchNextPage()}>More posts didn&apos;t load. Try again</Button>
        </p>
      )}
      {posts.length > 5 && !hasNextPage && <p className="py-6 text-center font-semibold">That&apos;s all of them.</p>}
    </section>
  );
};

export default PostFeed;
