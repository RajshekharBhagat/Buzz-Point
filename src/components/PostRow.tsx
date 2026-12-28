"use client";
import Image from "next/image";
import Link from "next/link";
import type { FeedPost } from "@/hooks/use-post";
import { warmth } from "@/lib/hive/heat";
import { hivePath, postPath, userPath } from "@/lib/paths";
import { previewOf } from "@/lib/postContent";
import { cn } from "@/lib/utils";
import HeatMeter from "./HeatMeter";
import PostOptions from "./PostOptions";
import PostVote from "./PostVote";
import TimeAgo from "./TimeAgo";

export const postLinkId = (postId: string) => `post-link-${postId}`;

interface PostRowProps {
  post: FeedPost;
  now: number;
  /** not needed inside a hive, where every post is from the same one */
  showHive: boolean;
  isOpen: boolean;
  /** another post is open: take its place in the history, so Back returns to the list */
  replace: boolean;
}

// the title link covers the whole row; these stay clickable above it
const above = "relative z-10";

const PostRow = ({ post, now, showHive, isOpen, replace }: PostRowProps) => {
  const { text, image } = previewOf(post.content);
  const hive = post.hive?.name;
  const author = post.author?.username;
  const href = postPath(hive ?? "", post._id);
  const warm = post.hotKey ? warmth(post.hotKey, now) : 0;

  return (
    <article
      className={cn(
        "relative flex rounded-lg bg-white outline-[3px] outline-ink hover:bg-[#fffaf0]",
        isOpen && "outline"
      )}
    >
      <div className={cn(above, "w-14 shrink-0 py-3 pl-2 sm:w-[72px] sm:pl-3")}>
        <PostVote
          postId={post._id}
          title={post.title}
          warmth={warm}
          upVotes={post.upVotes}
          downVotes={post.downVotes}
          userVote={post.userVote}
        />
      </div>
      <div className="min-w-0 flex-1 py-3 pl-2 pr-3 sm:pr-4">
        <div className="flex items-start justify-between gap-2">
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 pt-1 text-sm text-soft">
            {showHive && hive && (
              <Link href={hivePath(hive)} className={cn(above, "font-bold text-ink hover:underline")}>
                h/{hive}
              </Link>
            )}
            {author ? (
              <Link href={userPath(author)} className={cn(above, "truncate hover:text-ink hover:underline")}>
                {author}
              </Link>
            ) : (
              <span>Someone who left</span>
            )}
            <TimeAgo date={post.createdAt} />
          </p>
          <PostOptions postId={post._id} href={href} author={post.author?._id} className={cn(above, "-mr-2 -mt-2")} />
        </div>
        <h2 className="text-[19px] font-bold leading-snug [overflow-wrap:anywhere]">
          <Link
            id={postLinkId(post._id)}
            href={href}
            scroll={showHive}
            replace={replace}
            aria-current={isOpen ? "page" : undefined}
            className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
          >
            {post.title}
          </Link>
        </h2>
        {text && <p className="mt-1 line-clamp-2 [overflow-wrap:anywhere]">{text}</p>}
        {image && (
          <span className="relative mt-3 block aspect-video max-h-[300px] w-full overflow-hidden rounded-md bg-tint">
            <Image src={image} alt="" fill unoptimized className="object-cover" />
          </span>
        )}
        <p className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-soft">
          <span>
            {post.replyCount} {post.replyCount === 1 ? "reply" : "replies"}
          </span>
          <HeatMeter warmth={warm} />
        </p>
      </div>
    </article>
  );
};

export default PostRow;
