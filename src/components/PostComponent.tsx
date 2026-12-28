"use client";
import { formatTimeToNow } from "@/lib/utils";
import { ApiPost } from "@/models/Post.model";
import { Dot, MessageSquare } from "lucide-react";
import React from "react";
import EditorOutput from "./EditorOutput";
import PostVoteClient from "./PostVoteClient";
import Link from "next/link";
import PostOptions from "./PostOptions";
import CommentDrawer from "./CommentDrawer";
import { useSession } from "next-auth/react";

interface PostComponentProps {
  hiveName: string;
  post: ApiPost;
}

const PostComponent = ({ post, hiveName }: PostComponentProps) => {
  const { data: session } = useSession();
  const postId = post._id.toString();

  const displayHiveName = hiveName || post.hive?.name || "unknown";
  const authorUsername = post.author?.username || "unknown";
  const authorId = post.author?._id?.toString() || "";

  return (
    <div className="flex py-4 flex-col border-b border-gray-200">
      <div className="flex items-center justify-between gap-0.5 text-sm md:text-base text-gray-500 px-3">
        <div className="flex items-center max-w-[80%] min-w-0">
          {displayHiveName && displayHiveName !== "unknown" ? (
            <Link
              href={`/h/${displayHiveName}`}
              className="underline text-sm underline-offset-2 font-semibold text-gray-900 hover:text-gray-700 shrink-0"
            >
              h/{displayHiveName}
            </Link>
          ) : (
            <span className="font-semibold text-gray-900 shrink-0">
              h/unknown
            </span>
          )}
          <Dot className="shrink-0" />
          <Link
            href={`/u/${authorUsername}`}
            className="truncate text-xs hover:text-black"
          >
            u/{authorUsername}
          </Link>
          <Dot className="shrink-0" />
          <span className="shrink-0 text-xs">
            {formatTimeToNow(new Date(post.createdAt))}
          </span>
        </div>
        <PostOptions
          postId={postId}
          author={authorId}
          hiveName={displayHiveName}
        />
      </div>
      <h1 className="text-gray-900 text-xs mt-2 font-semibold leading-tight px-3">
        <Link
          href={`/h/${displayHiveName}/post/${postId}`}
          className="hover:text-gray-700 transition-colors duration-150"
        >
          {post.title}
        </Link>
      </h1>
      <EditorOutput content={post.content} />
      <div className="flex items-center px-3 gap-3">
        <CommentDrawer
          postId={postId}
          session={session}
          commentCount={post.replyCount}
        >
          <button className="flex items-center text-xs gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <MessageSquare className="size-6 md:size-5" />
            <span>{post.replyCount}</span>
          </button>
        </CommentDrawer>

        <PostVoteClient
          upVotes={post.upVotes}
          downVotes={post.downVotes}
          userVote={post.userVote}
          postId={postId}
          session={session}
        />
      </div>
    </div>
  );
};

export default PostComponent;
