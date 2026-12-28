import { useMutation, useQuery, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { updateCachedPosts } from "./use-post";
import { CommentFormData, LikeResponse } from "../../types/comment";

// Get comments for a post
export const useComments = (postId: string, limit: number = 10) => {
  return useInfiniteQuery({
    queryKey: ["comments", postId],
    queryFn: async ({ pageParam = 1 }) => {
      const { data } = await axios.get(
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
  });
};

// Like/unlike a comment
export const useLikeComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ commentId }: { commentId: string }) => {
      const response = await axios.post("/api/comment/like", { commentId });
      return response.data as LikeResponse;
    },
    onSuccess: (data, variables) => {
      // Update the comment in the cache
      queryClient.invalidateQueries({
        queryKey: ["comments"],
      });
    },
  });
};