"use client";
import { useSession } from "next-auth/react";
import { useComments } from "@/hooks/useComments";
import CommentThread from "./CommentThread";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

const CommentSection = ({ postId }: { postId: string }) => {
  const { status } = useSession();
  const { data, isLoading, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useComments(postId);
  const comments = [...new Map(data?.pages.flatMap((page) => page.data).map((c) => [c._id, c])).values()];

  return (
    <section aria-labelledby={`replies-${postId}`} aria-busy={isLoading}>
      <h2 id={`replies-${postId}`} className="mb-3 text-lg font-bold">
        Replies
      </h2>
      {isLoading && (
        <div className="grid gap-4">
          <Skeleton className="h-14" />
          <Skeleton className="h-14 w-4/5" />
        </div>
      )}
      {error && !data && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>The replies didn&apos;t load.</p>
          <Button variant="outline" onClick={() => refetch()}>Try again</Button>
        </div>
      )}
      {data && !comments.length && <p className="text-soft">No replies yet. The first one warms this post up.</p>}
      <ul className="grid grid-cols-1 gap-3">
        {comments.map((comment) => (
          <CommentThread key={comment._id} comment={comment} signedIn={status === "authenticated"} />
        ))}
      </ul>
      {hasNextPage && (
        <Button variant="outline" className="mt-4 w-full" onClick={() => fetchNextPage()} isLoading={isFetchingNextPage}>
          More replies
        </Button>
      )}
    </section>
  );
};

export default CommentSection;
