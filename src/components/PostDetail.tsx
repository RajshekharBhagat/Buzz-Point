"use client";

import { formatTimeToNow } from "@/lib/utils";
import { PopulatedPost } from "@/models/Post.model";
import { Dot, MessageSquare } from "lucide-react";
import React from "react";
import EditorOutput from "./EditorOutput";
import PostVoteClient from "./PostVoteClient";
import Link from "next/link";
import PostOptions from "./PostOptions";
import { useSession } from "next-auth/react";
import { useGetVotesByPostId } from "@/hooks/useVotes";

interface PostDetailProps {
  post: PopulatedPost;
  commentCount: number;
}

const PostDetail = ({ post, commentCount }: PostDetailProps) => {
  const { data: session } = useSession();
  const postId = post._id.toString();
  const { data: votesData, isLoading: votesLoading } = useGetVotesByPostId(postId);

  const upVoteCount = votesData?.filter((vote) => vote.type === "upVote").length || 0;
  const downVoteCount = votesData?.filter((vote) => vote.type === "downVote").length || 0;
  
  let userVote: "upVote" | "downVote" | null = null;
  if (session?.user.id) {
    const userVoteData = votesData?.find((vote) => vote.user === session.user.id);
    userVote = userVoteData?.type ?? null;
  }

  const displayHiveName = post.hive?.name || "unknown";
  const authorUsername = post.author?.username || "unknown";
  const authorId = post.author?._id?.toString() || "";

  return (
    <div className="bg-card border border-border rounded-lg shadow-sm p-4">
      <div className="flex items-center justify-between gap-0.5 text-sm md:text-base text-muted-foreground pb-3 border-b border-border mb-4">
        <div className="flex items-center max-w-[80%] min-w-0">
          {displayHiveName && displayHiveName !== "unknown" ? (
            <Link
              href={`/h/${displayHiveName}`}
              className="underline text-sm underline-offset-2 font-semibold text-foreground hover:text-primary shrink-0"
            >
              h/{displayHiveName}
            </Link>
          ) : (
            <span className="font-semibold text-foreground shrink-0">
              h/unknown
            </span>
          )}
          <Dot className="shrink-0" />
          <Link
            href={`/u/${authorUsername}`}
            className="truncate hover:text-foreground"
          >
            u/{authorUsername}
          </Link>
          <Dot className="shrink-0" />
          <span className="shrink-0 text-xs">
            {formatTimeToNow(post.createdAt)}
          </span>
        </div>
        <PostOptions
          postId={postId}
          author={authorId}
          hiveName={displayHiveName}
        />
      </div>

      <h1 className="text-foreground text-lg md:text-xl font-semibold leading-tight mb-4">
        {post.title}
      </h1>

      <EditorOutput content={post.content} />

      <div className="flex items-center justify-between pt-4 border-t border-border">
        <div className="flex items-center gap-2 text-muted-foreground">
          <MessageSquare className="w-4 h-4" />
          <span className="text-sm">
            {commentCount} {commentCount === 1 ? "Comment" : "Comments"}
          </span>
        </div>

        {!votesLoading && (
          <PostVoteClient
            downVoteCount={downVoteCount}
            upVoteCount={upVoteCount}
            userVote={userVote}
            postId={postId}
            session={session}
          />
        )}
      </div>
    </div>
  );
};

export default PostDetail;