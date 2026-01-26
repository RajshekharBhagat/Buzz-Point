"use client";
import { formatTimeToNow } from "@/lib/utils";
import { ApiPost } from "@/models/Post.model";
import { Dot, MessageSquare } from "lucide-react";
import React, { useEffect, useState, useCallback } from "react";
import EditorOutput from "./EditorOutput";
import PostVoteClient from "./PostVoteClient";
import Link from "next/link";
import PostOptions from "./PostOptions";
import CommentDrawer from "./CommentDrawer";
import { useSession } from "next-auth/react";
import { useGetVotesByPostId } from "@/hooks/useVotes";

interface PostComponentProps {
  hiveName: string;
  post: ApiPost & { commentCount?: number };
  commentAmt: number;
}

interface VoteData {
  upVoteCount: number;
  downVoteCount: number;
  userVote: "upVote" | "downVote" | null;
}

const PostComponent = ({ post, hiveName, commentAmt }: PostComponentProps) => {
  const actualCommentCount = post.commentCount ?? commentAmt;
  const { data: session } = useSession();
  const postId = post._id.toString();
  const [voteState, setVoteState] = useState<VoteData>({
    upVoteCount: 0,
    downVoteCount: 0,
    userVote: null,
  });
  
  const {data: votesData, isLoading: votesLoading} = useGetVotesByPostId(postId);

  useEffect(() => {
    if (votesData) {
      const upVotes = votesData.filter((vote) => vote.type === "upVote").length;
      const downVotes = votesData.filter(
        (vote) => vote.type === "downVote"
      ).length;

      let userVote: "upVote" | "downVote" | null = null;

      if (session?.user.id) {
        const userVoteData = votesData.find(
          (vote) => vote.user === session.user.id
        );
        userVote = userVoteData?.type ?? null;
      }

      setVoteState({
        upVoteCount: upVotes,
        downVoteCount: downVotes,
        userVote,
      });
    }
  }, [votesData, session?.user.id]);

  const updateVoteState = useCallback((newVoteState: Partial<VoteData>) => {
    setVoteState((prev) => ({ ...prev, ...newVoteState }));
  }, []);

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
          commentCount={actualCommentCount}
        >
          <button className="flex items-center text-xs gap-1 text-muted-foreground hover:text-foreground transition-colors">
            <MessageSquare className="size-6 md:size-5" />
            <span>{actualCommentCount}</span>
          </button>
        </CommentDrawer>

        {votesLoading ? (
          <div className="flex items-center gap-2">
            <div className="w-16 h-8 bg-gray-200 animate-pulse rounded"></div>
          </div>
        ) : (
          <PostVoteClient
            downVoteCount={voteState.downVoteCount}
            upVoteCount={voteState.upVoteCount}
            userVote={voteState.userVote}
            postId={postId}
            session={session}
            onVoteUpdate={updateVoteState}
          />
        )}
      </div>
    </div>
  );
};

export default PostComponent;
