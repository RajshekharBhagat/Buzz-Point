import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios, { AxiosError } from "axios";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mergeView, withSeat, withVotes } from "@/lib/hive/mapView";
import type { ApiResponse } from "../../types/ApiResponse";
import type { MapUpdate, MapView, ReplayData } from "../../types/hive-map";
import type { VoteState, VoteType } from "../../types/vote";
import { updateCachedPosts } from "./use-post";
import { nextVotes } from "./useVotes";

const EVERY_MS = 5_000;
const WORLD_EVERY_MS = 10_000;

/** `doneAt` is when the server confirmed the vote. Until then the vote is only on this screen. */
type MyVote = { state: VoteState; doneAt?: number };

const messageOf = (error: unknown, otherwise: string) =>
  (error as AxiosError<{ message?: string }>).response?.data?.message ?? otherwise;

async function openMap(hiveName: string | null, signal: AbortSignal) {
  const { data } = await axios.get<ApiResponse<MapView>>("/api/hive/map", { params: hiveName === null ? {} : { hiveName }, signal });
  return data.data as MapView;
}

/**
 * The live map of a hive. Asking for news also tells the others where you are.
 * `seat` is the post you have open, or null. It can also be changed with `move`.
 * Without a hive name it is the map of the hives. You can look and vote there, but your bee is not on it.
 * `vote` works for the posts in `view`. A vote on a post is ignored while the previous vote on it is still being sent.
 */
export function useHiveMap(hiveName: string | null, seat: string | null) {
  const queryClient = useQueryClient();
  const { queryKey, read, change } = useMemo(() => {
    const queryKey = ["hive-map", hiveName];
    return {
      queryKey,
      read: () => queryClient.getQueryData<MapView>(queryKey),
      change: (update: (view: MapView) => MapView) =>
        queryClient.setQueryData<MapView>(queryKey, (view) => view && update(view)),
    };
  }, [queryClient, hiveName]);

  const here = useRef(seat);
  const myVotes = useRef(new Map<string, MyVote>());
  const [voteError, setVoteError] = useState<string | null>(null);

  /** An answer that was asked for before a vote was saved still has the old count. */
  const keepMyVotes = (view: MapView, askedAt: number) => {
    const votes = new Map<string, VoteState>();
    myVotes.current.forEach(({ state, doneAt }, post) => {
      if (doneAt === undefined || doneAt >= askedAt) votes.set(post, state);
      else myVotes.current.delete(post);
    });
    return votes.size ? withVotes(view, votes) : view;
  };

  const map = useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const askedAt = performance.now();
      const view = read();
      if (!hiveName || !view?.hive) {
        const opened = await openMap(hiveName, signal);
        const latest = read();
        const merged = latest ? mergeView(latest, keepMyVotes(opened, askedAt)) : opened;
        return hiveName ? withSeat(merged, here.current) : merged;
      }
      let news: MapUpdate;
      try {
        const body = { hiveId: view.hive._id, post: here.current };
        const { data } = await axios.post<ApiResponse<MapUpdate>>("/api/hive/map", body, { signal });
        news = data.data as MapUpdate;
      } catch (error) {
        // signed out, or the guest cookie is gone: opening the map again gives a new one
        if ((error as AxiosError).response?.status !== 401) throw error;
        news = await openMap(hiveName, signal);
      }
      const latest = read() ?? view; // you may have voted meanwhile
      const merged = mergeView(latest, keepMyVotes({ ...latest, ...news }, askedAt));
      return withSeat(merged, here.current);
    },
    refetchInterval: hiveName === null ? WORLD_EVERY_MS : EVERY_MS, // stops by itself while the tab is hidden
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
    structuralSharing: false, // mergeView already keeps what did not change
    retry: false, // the next check is only five seconds away
  });

  const { refetch, data: view } = map;
  const isOpen = view !== undefined;

  const move = useCallback(
    (post: string | null) => {
      if (!hiveName || here.current === post) return;
      here.current = post;
      change((now) => withSeat(now, post));
      void refetch({ cancelRefetch: true });
    },
    [change, refetch, hiveName]
  );

  useEffect(() => move(seat), [move, seat]);

  // opening the map only looks; this says that you are here
  useEffect(() => {
    if (isOpen && hiveName) void refetch({ cancelRefetch: false });
  }, [isOpen, hiveName, refetch]);

  // tell the others at once when the page closes
  const hiveId = view?.hive?._id;
  useEffect(() => {
    if (!hiveId) return;
    const leave = () => {
      if (here.current) navigator.sendBeacon("/api/hive/map", JSON.stringify({ hiveId, post: null }));
    };
    window.addEventListener("pagehide", leave);
    return () => window.removeEventListener("pagehide", leave);
  }, [hiveId]);

  const vote = useCallback(async (postId: string, type: VoteType) => {
    const post = read()?.posts.find((p) => p._id === postId);
    const last = myVotes.current.get(postId);
    if (!post || (last && last.doneAt === undefined)) return;
    const before: VoteState = { upVotes: post.upVotes, downVotes: post.downVotes, userVote: post.userVote };

    const show = (state: VoteState, doneAt?: number) => {
      myVotes.current.set(postId, { state, doneAt });
      change((now) => withVotes(now, new Map([[postId, state]])));
    };
    setVoteError(null);
    show(nextVotes(before, type));
    try {
      const { data } = await axios.patch<ApiResponse<VoteState>>("/api/vote", { postId, voteType: type });
      const saved = data.data as VoteState;
      show(saved, performance.now());
      updateCachedPosts(queryClient, (p) => (p._id === postId ? { ...p, ...saved } : p));
    } catch (error) {
      show(before, performance.now());
      setVoteError(messageOf(error, "Your vote wasn't saved. Please try again."));
    }
  }, [queryClient, read, change]);

  const loadReplay = useCallback(() =>
    queryClient.fetchQuery({
      queryKey: ["hive-replay", hiveName],
      queryFn: async () => {
        const hive = read()?.hive?._id;
        if (!hive) throw new Error("The map is not open yet");
        const { data } = await axios.get<ApiResponse<ReplayData>>("/api/hive/replay", { params: { hiveId: hive } });
        return data.data as ReplayData;
      },
      staleTime: 60_000,
    }), [queryClient, hiveName, read]);

  return {
    view,
    // "paused" means the browser is offline and the next check is waiting
    isLive: map.isSuccess && map.fetchStatus !== "paused",
    error: voteError ?? (map.error ? messageOf(map.error, "The live map can't be reached. Trying again.") : null),
    move,
    vote,
    loadReplay,
  };
}
