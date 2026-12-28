import { InfiniteData, useMutation, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { updateCachedPosts } from "./use-post";
import { CommentFormData, LikeResponse, NestedComment } from "../../types/comment";
import { useToast } from "./use-toast";

type CommentPage = { data: NestedComment[]; pagination: { hasMore: boolean } };

/** Applies a like to one comment, however deep it is. */
const withLike = (comments: NestedComment[], id: string, liked: boolean): NestedComment[] =>
  comments.map((comment) => {
    if (comment._id !== id) return { ...comment, replies: withLike(comment.replies, id, liked) };
    if (!!comment.userLike === liked) return comment;
    return { ...comment, userLike: liked ? "like" : null, likeCount: comment.likeCount + (liked ? 1 : -1) };
  });

// Get comments for a post
export const useComments = (postId: string, limit: number = 10) => {
  return useInfiniteQuery({
    queryKey: ["comments", postId],
    queryFn: async ({ pageParam = 1 }) => {
      const { data } = await axios.get<CommentPage>(
        `/api/comment?postId=${postId}&page=${pageParam}&limit=${limit}`
      );
      return data;
    },
    getNextPageParam: (lastPage, pages) => {
      return lastPage.pagination.hasMore
        ? pages.length + 1
        : undefined;
    },
    initialPageParam: 1,
  });
};

// Create a comment
export const useCreateComment = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CommentFormData) => {
      const response = await axios.post("/api/comment", data);
      return response.data;
    },
    onSuccess: (data, variables) => {
      // Invalidate and refetch comments
      queryClient.invalidateQueries({
        queryKey: ["comments", variables.postId],
      });
      updateCachedPosts(queryClient, (post) =>
        post._id === variables.postId ? { ...post, replyCount: post.replyCount + 1 } : post
      );
    },
    onError: () => {
      toast({ title: "Your reply wasn't sent", description: "It is still in the box. Please try again.", variant: "destructive" });
    },
  });
};

// Like/unlike a comment
export const useLikeComment = (postId: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const setLiked = (id: string, liked: boolean) =>
    queryClient.setQueryData<InfiniteData<CommentPage>>(["comments", postId], (old) =>
      old && { ...old, pages: old.pages.map((page) => ({ ...page, data: withLike(page.data, id, liked) })) }
    );

  return useMutation({
    mutationFn: async ({ commentId }: { commentId: string; liked: boolean }) => {
      const response = await axios.post("/api/comment/like", { commentId });
      return response.data as LikeResponse;
    },
    onMutate: ({ commentId, liked }) => setLiked(commentId, liked),
    onSuccess: (data, { commentId }) => setLiked(commentId, data.action === "liked"),
    onError: (_error, { commentId, liked }) => {
      setLiked(commentId, !liked);
      toast({ title: "Your like wasn't saved", description: "Please try again.", variant: "destructive" });
    },
  });
};
