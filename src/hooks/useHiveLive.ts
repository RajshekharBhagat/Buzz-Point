import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios, { AxiosError } from "axios";
import type { ApiResponse } from "../../types/ApiResponse";
import type { ChatMessage, LiveUpdate } from "../../types/live";

const CHAT_EVERY_MS = 2_000;
const ONLINE_EVERY_MS = 10_000;

const chatKey = (hiveId: string) => ["hive-chat", hiveId];
const onlineKey = (hiveId: string) => ["hive-online", hiveId];

async function askLive(body: { hiveId: string; chat: boolean; since?: string }) {
  const { data } = await axios.post<ApiResponse<LiveUpdate>>("/api/hive/live", body);
  return data.data as LiveUpdate;
}

function merge(current: ChatMessage[], incoming: ChatMessage[]) {
  const known = new Set(current.map((m) => m._id));
  const fresh = incoming.filter((m) => !known.has(m._id));
  if (!fresh.length) return current; // same array, so nothing re-renders
  return [...current, ...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** How many members are here. Asking also tells the others that you are. */
export function useHiveOnline(hiveId: string, enabled: boolean) {
  return useQuery({
    queryKey: onlineKey(hiveId),
    queryFn: async () => (await askLive({ hiveId, chat: false })).online,
    refetchInterval: ONLINE_EVERY_MS, // stops by itself while the tab is hidden
    enabled,
  });
}

export function useHiveChat(hiveId: string, enabled: boolean) {
  const queryClient = useQueryClient();
  const key = chatKey(hiveId);
  const read = () => queryClient.getQueryData<ChatMessage[]>(key) ?? [];

  const chat = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { online, messages } = await askLive({ hiveId, chat: true, since: read().at(-1)?.createdAt });
      queryClient.setQueryData(onlineKey(hiveId), online);
      return merge(read(), messages); // read again: you may have sent something meanwhile
    },
    refetchInterval: CHAT_EVERY_MS,
    refetchOnWindowFocus: "always",
    retry: false, // the next check is only two seconds away
    enabled,
  });

  const send = useMutation({
    mutationFn: async (content: string) => {
      const { data } = await axios.post<ApiResponse<ChatMessage>>("/api/hive/chat", { hiveId, content });
      return data.data as ChatMessage;
    },
    onSuccess: (message) => {
      queryClient.setQueryData<ChatMessage[]>(key, (current = []) => merge(current, [message]));
    },
  });

  const problem = send.error
    ? (send.error as AxiosError<{ message?: string }>).response?.data?.message ??
      "Your message wasn't sent. Please try again."
    : "";

  return {
    messages: chat.data ?? [],
    // "paused" means the browser is offline and the next check is waiting
    isConnected: chat.isSuccess && chat.fetchStatus !== "paused",
    isLoading: chat.isLoading,
    send,
    problem,
  };
}
