"use client";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FeedPost, updateCachedPosts } from "@/hooks/use-post";
import { useNow } from "@/hooks/useNow";
import { warmth } from "@/lib/hive/heat";
import { hivePath, postPath, userPath } from "@/lib/paths";
import EditorOutput from "./EditorOutput";
import HeatMeter from "./HeatMeter";
import PostOptions from "./PostOptions";
import PostVote from "./PostVote";
import TimeAgo from "./TimeAgo";
import UserAvatar from "./UserAvatar";

interface PostDetailProps {
  post: FeedPost;
  /** server time when the post was loaded */
  loadedAt: number;
  titleId?: string;
  /** in the panel, closing it is better than opening the hive a second time */
  onDeleted?: () => void;
}

const PostDetail = ({ post: loaded, loadedAt, titleId, onDeleted }: PostDetailProps) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const now = useNow(loadedAt);

  // read from the cache, so a vote or reply made in the list shows here too
  const { data: post } = useQuery({
    queryKey: ["post", loaded._id],
    queryFn: () => loaded,
    initialData: loaded,
    staleTime: Infinity,
    gcTime: 0,
  });

  // and the other way round: this post was just loaded, so its numbers are newer than the list's
  useEffect(() => {
    const { upVotes, downVotes, userVote, replyCount, hotKey } = loaded;
    updateCachedPosts(queryClient, (row) =>
      row._id === loaded._id ? { ...row, upVotes, downVotes, userVote, replyCount, hotKey } : row
    );
  }, [loaded, queryClient]);

  const { username, name, image } = post.author ?? {};
  const warm = post.hotKey ? warmth(post.hotKey, now) : 0;

  return (
    <div>
      <div className="flex items-center gap-2.5 text-[15px]">
        <UserAvatar user={{ username, name, image }} className="h-10 w-9" />
        <p className="min-w-0 flex-1 leading-tight">
          {username ? (
            <Link href={userPath(username)} className="block truncate font-bold hover:underline">
              {username}
            </Link>
          ) : (
            <span className="block font-bold">Someone who left</span>
          )}
          <span className="text-sm text-soft">
            <TimeAgo date={post.createdAt} /> in{" "}
            <Link href={hivePath(post.hive.name)} className="font-semibold text-ink hover:underline">
              h/{post.hive.name}
            </Link>
          </span>
        </p>
        <PostOptions
          postId={post._id}
          href={postPath(post.hive.name, post._id)}
          author={post.author?._id}
          onDeleted={onDeleted ?? (() => router.push(hivePath(post.hive.name)))}
        />
      </div>
      <h1 id={titleId} tabIndex={-1} className="mb-4 mt-4 font-pixel text-[30px] leading-[1.1] outline-none [overflow-wrap:anywhere]">
        {post.title}
      </h1>
      <EditorOutput content={post.content} />
      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 border-y border-border py-1.5 text-[15px]">
        <PostVote
          layout="line"
          postId={post._id}
          title={post.title}
          warmth={warm}
          upVotes={post.upVotes}
          downVotes={post.downVotes}
          userVote={post.userVote}
        />
        <HeatMeter warmth={warm} />
      </div>
    </div>
  );
};

export default PostDetail;
