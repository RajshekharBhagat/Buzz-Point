import { InfiniteData, QueryClient, keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { ApiResponse } from "../../types/ApiResponse";
import { useToast } from "./use-toast";
import { INFINITE_SCROLLING_PAGINATION_RESULTS } from "@/config";
import { ApiPost } from "@/models/Post.model";
import type { Sort } from "@/lib/hive/sorts";


export type FeedPost = ApiPost & { hotKey?: number | null };
type PostPage = {
  posts: FeedPost[];
  nextCursor: string | null;
  /** server time, in ms */
  loadedAt: number;
};

/** Applies a change to every loaded feed, and to the open post. Return null to take the post out. */
export function updateCachedPosts(
  queryClient: QueryClient,
  change: (post: FeedPost) => ApiPost | null,
  queryKey: string[] = ["infinite-posts"]
) {
  queryClient.setQueriesData<InfiniteData<PostPage>>({ queryKey }, (old) =>
    old && {
      ...old,
      pages: old.pages.map((page) => ({
        ...page,
        posts: page.posts.map(change).filter((post): post is FeedPost => post !== null),
      })),
    }
  );
  queryClient.setQueriesData<FeedPost>({ queryKey: ["post"] }, (old) => (old && change(old)) ?? old);
}

async function getPosts(params: Record<string, string | undefined | null>): Promise<PostPage> {
  const given = Object.entries(params).filter((entry): entry is [string, string] => !!entry[1]);
  const { data, headers } = await axios.get(`/api/post?${new URLSearchParams(given)}`);
  return { ...data, loadedAt: Date.parse(headers.date) || Date.now() };
}

interface UseInfinitePostsProps {
  type?: "feed" | "hive" | "user-posts" | "saved";
  hiveName?: string;
  username?: string;
  sort?: Sort;
  /** only posts with this in the title */
  q?: string;
}
export const useInfinitePosts = ({
  type = "feed",
  hiveName,
  username,
  sort = "hot",
  q = "",
}: UseInfinitePostsProps) => {
  const isRanked = type === "feed" || type === "hive";

  return useInfiniteQuery({
    queryKey: ["infinite-posts", type, hiveName ?? username ?? "", isRanked ? sort : "new", q],
    queryFn: ({ pageParam }) =>
      getPosts({
        limit: String(INFINITE_SCROLLING_PAGINATION_RESULTS),
        type,
        sort,
        hiveName,
        username,
        q,
        cursor: pageParam,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    placeholderData: keepPreviousData, // no flash while typing a search
    // Loading again would move the rows under someone's mouse. useHasNewPosts offers it instead.
    staleTime: type === "saved" ? 0 : Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
};

/** True once someone has posted since the list was loaded. */
export const useHasNewPosts = (
  { type = "feed", hiveName }: Pick<UseInfinitePostsProps, "type" | "hiveName">,
  since: number | undefined
) => {
  const { data } = useQuery({
    queryKey: ["newest-post", type, hiveName ?? ""],
    queryFn: async () => (await getPosts({ limit: "1", sort: "new", type, hiveName })).posts[0]?.createdAt ?? null,
    refetchInterval: 60 * 1000,
    enabled: since !== undefined && (type === "feed" || type === "hive"),
  });
  return !!data && since !== undefined && Date.parse(data) > since;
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
      const before = queryClient.getQueriesData({ queryKey: ["infinite-posts"] });
      updateCachedPosts(queryClient, (post) => (post._id === postId ? null : post));
      return before;
    },
    onSuccess: () => {
      toast({
        title: "Post deleted",
      });
    },
    onError: (_error, _nothing, before) => {
      before?.forEach(([key, data]) => queryClient.setQueryData<unknown>(key, data));
      toast({
        title: "The post wasn't deleted",
        description: "Please try again.",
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
        title: "The post wasn't saved",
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
      toast({ title: "Removed from your saved posts" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["infinite-posts", "saved"] });
      queryClient.invalidateQueries({ queryKey: ["isPostSaved", postId] });
    },
    onError: () => {
      toast({
        title: "The post is still saved. Please try again.",
        variant: "destructive",
      });
    },
  });
}