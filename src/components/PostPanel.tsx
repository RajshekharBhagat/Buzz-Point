"use client";
import { useEffect, useId } from "react";
import { ArrowLeft, X } from "lucide-react";
import { useRouter } from "next/navigation";
import type { FeedPost } from "@/hooks/use-post";
import CommentForm from "./CommentForm";
import CommentSection from "./CommentSection";
import Notice from "./Notice";
import PostDetail from "./PostDetail";
import { postLinkId } from "./PostRow";
import { Button } from "./ui/button";

/** A post opened from its hive. The list stays where it was, so closing is simply going back. */
const PostPanel = ({ post, loadedAt }: { post: FeedPost | null; loadedAt: number }) => {
  const router = useRouter();
  const titleId = useId();
  const id = post?._id;

  useEffect(() => {
    document.getElementById(titleId)?.focus({ preventScroll: true });
    return () => {
      // back in the list: continue from the row this post came from
      setTimeout(() => {
        if (id && !/\/post\//.test(window.location.pathname)) {
          document.getElementById(postLinkId(id))?.focus({ preventScroll: true });
        }
      });
    };
  }, [id, titleId]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex justify-between border-b border-border p-1.5">
        <Button variant="ghost" onClick={() => router.back()} className="lg:hidden">
          <ArrowLeft aria-hidden className="size-5" />
          Back
        </Button>
        <p className="hidden self-center pl-3.5 font-bold lg:block">Post</p>
        <Button variant="ghost" onClick={() => router.back()} className="max-lg:hidden">
          Close
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      {post ? (
        <>
          {/* relative: it also holds the hidden labels in there, which would make the page taller */}
          <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
            <PostDetail post={post} loadedAt={loadedAt} titleId={titleId} onDeleted={() => router.back()} />
            <div className="mt-6">
              <CommentSection postId={post._id} />
            </div>
          </div>
          <div className="border-t border-border p-3">
            <CommentForm postId={post._id} />
          </div>
        </>
      ) : (
        <Notice title="This post is gone">It was deleted, or the link is wrong.</Notice>
      )}
    </div>
  );
};

export default PostPanel;
