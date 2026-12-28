import { InfiniteData, QueryClient, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { ApiResponse } from "../../types/ApiResponse";
import { useToast } from "./use-toast";
import { INFINITE_SCROLLING_PAGINATION_RESULTS } from "@/config";
import { ApiPost } from "@/models/Post.model";
import type { Sort } from "@/lib/hive/sorts";


type PostPage = { posts: ApiPost[]; nextCursor: string | null };

/** Applies a change to every loaded feed. Return null to take the post out. */
export function updateCachedPosts(
  queryClient: QueryClient,
  change: (post: ApiPost) => ApiPost | null,
  queryKey: string[] = ["infinite-posts"]
) {
  queryClient.setQueriesData<InfiniteData<PostPage>>({ queryKey }, (old) =>
    old && {
      ...old,
      pages: old.pages.map((page) => ({
        ...page,
        posts: page.posts.map(change).filter((post): post is ApiPost => post !== null),
      })),
    }
  );
}

interface UseInfinitePostsProps {
  type?: "feed" | "hive" | "user-posts" | "saved";
  hiveName?: string;
  username?: string;
  sort?: Sort;
}
export const useInfinitePosts = ({
  type = "feed",
  hiveName,
  username,
  sort = "hot",
}: UseInfinitePostsProps) => {
  const isRanked = type === "feed" || type === "hive";

  return useInfiniteQuery({
    queryKey: ["infinite-posts", type, hiveName ?? username ?? "", isRanked ? sort : "new"],
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: INFINITE_SCROLLING_PAGINATION_RESULTS.toString(),
        type,
        sort,
      });
      if (hiveName) params.set("hiveName", hiveName);
      if (username) params.set("username", username);
      if (pageParam) params.set("cursor", pageParam);
      const { data } = await axios.get<PostPage>(`/api/post?${params}`);
      return data;
    },
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    refetchOnWindowFocus: type === "saved",
    staleTime: type === "saved" ? 0 : 60 * 1000,
  });
};


export const useIsPostSaved = (postId: string, enabled: boolean = false) => {
  return useQuery({
    queryKey: ["isPostSaved", postId],
    queryFn: async () => {
      const res = await axios.get(`/api/post/isSaved?postId=${postId}`);
      return res.data.isSaved as boolean;
    },
    enabled: enabled,
    staleTime: 1000 * 60 * 5,
  });
};

export const useDeletePostById = (postId: string) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async () => {
      const { data: response } = await axios.delete<ApiResponse<undefined>>(
        `/api/post/delete?postId=${postId}`
      );
      return response;
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["infinite-posts"] });
      updateCachedPosts(queryClient, (post) => (post._id === postId ? null : post));
    },
    onSuccess: () => {
      toast({
        title: "Post Deleted",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["infinite-posts"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete post",
        variant: "destructive",
      });
    },
  });
};

export const useSavePostById = (postId : string) => {
  const {toast} = useToast();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      return axios.post(`/api/post/save?postId=${postId}`);
    },
    onSuccess: () => {
      toast({ title: "Post saved" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["isPostSaved", postId] });
    },
    onError: () => {
      toast({
        title: "Failed to save post",
        variant: "destructive",
      });
    },
  });
}

export const useUnsavePostById = (postId: string) => {
  const {toast} = useToast()
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      return axios.delete(`/api/post/unSave?postId=${postId}`);
    },
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["infinite-posts", "saved"] });
      updateCachedPosts(queryClient, (post) => (post._id === postId ? null : post), ["infinite-posts", "saved"]);
    },
    onSuccess: () => {
      toast({ title: "Post unsaved" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["infinite-posts", "saved"] });
      queryClient.invalidateQueries({ queryKey: ["isPostSaved", postId] });
    },
    onError: () => {
      toast({
        title: "Failed to unsave post",
        variant: "destructive",
      });
    },
  });
}