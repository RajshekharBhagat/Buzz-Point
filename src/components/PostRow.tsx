"use client";
import Image from "next/image";
import Link from "next/link";
import type { FeedPost } from "@/hooks/use-post";
import { warmth } from "@/lib/hive/heat";
import { plural } from "@/lib/hive/words";
import { hivePath, postPath, userPath } from "@/lib/paths";
import { previewOf } from "@/lib/postContent";
import { cn } from "@/lib/utils";
import HeatCell from "./HeatCell";
import HeatMeter from "./HeatMeter";
import PostOptions from "./PostOptions";
import PostVote from "./PostVote";
import TimeAgo from "./TimeAgo";

export const postLinkId = (postId: string) => `post-link-${postId}`;

interface PostRowProps {
  post: FeedPost;
  now: number;
  /** its number in a ranked list */
  place?: number;
  /** not needed inside a hive, where every post is from the same one */
  showHive: boolean;
  isOpen: boolean;
  /** another post is open: take its place in the history, so Back returns to the list */
  replace: boolean;
}

// the title link covers the whole row; these stay clickable above it
const above = "relative z-10";

const PostRow = ({ post, now, place, showHive, isOpen, replace }: PostRowProps) => {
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
      <div className="shrink-0 py-3 pl-3 sm:pl-4">
        <HeatCell warmth={warm} place={place} />
      </div>
      <div className="min-w-0 flex-1 py-3 pl-2.5">
        <h2 className="text-lg font-bold leading-snug [overflow-wrap:anywhere]">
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
        <p className="text-sm text-soft [overflow-wrap:anywhere]">
          {showHive && hive && (
            <>
              <Link href={hivePath(hive)} className={cn(above, "hover:text-ink hover:underline")}>
                h/{hive}
              </Link>
              ,{" "}
            </>
          )}
          {author ? (
            <Link href={userPath(author)} className={cn(above, "hover:text-ink hover:underline")}>
              {author}
            </Link>
          ) : (
            "Someone who left"
          )}
          , <TimeAgo date={post.createdAt} />, {plural(post.replyCount, "reply", "replies")}
        </p>
        {text && <p className="mt-1.5 line-clamp-2 [overflow-wrap:anywhere]">{text}</p>}
        {image && (
          <span className="relative mt-3 block aspect-video max-h-[300px] w-full overflow-hidden rounded-md bg-tint">
            <Image src={image} alt="" fill unoptimized className="object-cover" />
          </span>
        )}
        <div className="-mb-2 flex items-center justify-between text-sm text-soft">
          <HeatMeter warmth={warm} />
          <PostOptions postId={post._id} href={href} author={post.author?._id} className={above} />
        </div>
      </div>
      <div className={cn(above, "w-14 shrink-0 py-2 pl-1 sm:w-16 sm:pl-2")}>
        <PostVote postId={post._id} title={post.title} upVotes={post.upVotes} downVotes={post.downVotes} userVote={post.userVote} />
      </div>
    </article>
  );
};

export default PostRow;
