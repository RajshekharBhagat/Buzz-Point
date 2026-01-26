"use client";

import { Session } from "next-auth";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useCreateComment } from "../hooks/useComments";
import { Textarea } from "./ui/textarea";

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

  const handleCancel = () => {
    setContent("");
    onCancel?.();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={placeholder}
        className="min-h-[120px] resize-none border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-lg"
        disabled={isPending}
      />

      <div className="flex items-center justify-between">
        <div className="text-xs text-gray-500">
          {content.length > 0 && `${content.length} characters`}
        </div>

        <div className="flex items-center gap-3">
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              onClick={handleCancel}
              disabled={isPending}
              size="sm"
              className="text-gray-600 hover:text-gray-800"
            >
              Cancel
            </Button>
          )}

          <Button
            type="submit"
            disabled={isPending || !content.trim()}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6"
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            {parentCommentId ? "Reply" : "Comment"}
          </Button>
        </div>
      </div>
    </form>
  );
};

export default CommentForm;