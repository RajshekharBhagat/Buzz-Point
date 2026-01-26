"use client";

import { Session } from "next-auth";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Send } from "lucide-react";
import { useCreateComment } from "../hooks/useComments";
import { Input } from "./ui/input";
import UserAvatar from "./UserAvatar";

interface CommentFormProps {
  postId: string;
  parentCommentId?: string;
  session: Session;
  onSuccess?: () => void;
  onCancel?: () => void;
  placeholder?: string;
}

const CommentForm = ({
  postId,
  parentCommentId,
  session,
  onSuccess,
  onCancel,
  placeholder = "What are your thoughts?",
}: CommentFormProps) => {
  const [content, setContent] = useState("");
  const { mutate: createComment, isPending } = useCreateComment();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim()) return;

    createComment(
      {
        content: content.trim(),
        postId,
        parentCommentId,
      },
      {
        onSuccess: () => {
          setContent("");
          onSuccess?.();
        },
      }
    );
  };


  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-3">
      {/* User Avatar */}
      <UserAvatar
        user={session.user}
        className="w-8 h-8 flex-shrink-0"
      />

      {/* Input Field */}
      <div className="flex-1 relative">
        <Input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={placeholder}
          className="pr-12 h-10 text-sm border-border focus:border-primary"
          disabled={isPending}
          maxLength={500}
        />

        {/* Send Button */}
        <button
          type="submit"
          disabled={isPending || !content.trim()}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </div>
    </form>
  );
};

export default CommentForm;