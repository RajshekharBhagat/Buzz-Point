"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import TextareaAutosize from "react-textarea-autosize";
import { Button } from "@/components/ui/button";
import { useCreateComment } from "@/hooks/useComments";
import SignInLink from "./SignInLink";
import { Skeleton } from "./ui/skeleton";

interface CommentFormProps {
  postId: string;
  parentCommentId?: string;
  label?: string;
  autoFocus?: boolean;
  /** sent or cancelled */
  onDone?: () => void;
}

const MAX = 1000;

const CommentForm = ({ postId, parentCommentId, label = "Your reply", autoFocus, onDone }: CommentFormProps) => {
  const { status } = useSession();
  const [content, setContent] = useState("");
  const { mutate: createComment, isPending } = useCreateComment();
  const text = content.trim();

  if (status === "loading") return <Skeleton className="h-11 w-full" />;
  if (status === "unauthenticated") {
    return (
      <div className="flex items-center justify-between gap-3">
        <p>Sign in to reply.</p>
        <SignInLink>Sign in</SignInLink>
      </div>
    );
  }

  const send = () => {
    if (!text || isPending) return;
    createComment(
      { content: text, postId, parentCommentId },
      {
        onSuccess: () => {
          setContent("");
          onDone?.();
        },
      }
    );
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
      className="flex items-end gap-2"
    >
      <TextareaAutosize
        value={content}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) send();
          if (event.key === "Escape" && parentCommentId) {
            event.stopPropagation(); // close only this form, not the post
            onDone?.();
          }
        }}
        aria-label={label}
        placeholder={label}
        autoFocus={autoFocus}
        maxLength={MAX}
        maxRows={6}
        className="min-h-11 min-w-0 flex-1 resize-none rounded-lg border-[1.5px] border-input bg-white px-3 py-2.5 leading-[21px] placeholder:text-soft"
      />
      <Button type="submit" disabled={!text} isLoading={isPending}>
        Reply
      </Button>
    </form>
  );
};

export default CommentForm;
