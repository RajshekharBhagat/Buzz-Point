import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios, { AxiosError } from "axios";
import type { ApiResponse } from "../../types/ApiResponse";
import type { SealRequest, SealResult } from "../../types/hive-map";

/** Turns chat messages into a post. */
export function useSeal(onSealed: (postId: string) => void) {
  const queryClient = useQueryClient();
  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: async (request: SealRequest) => {
      const { data } = await axios.post<ApiResponse<SealResult>>("/api/hive/seal", request);
      if (!data.data?.postId) throw new Error("No post came back");
      return data.data;
    },
    onSuccess: ({ postId }) => {
      queryClient.removeQueries({ queryKey: ["infinite-posts"] }); // the lists don't have it yet
      onSealed(postId);
    },
  });
  const problem = error
    ? (error as AxiosError<{ message?: string }>).response?.data?.message ?? "The post wasn't made. Please try again."
    : "";
  return { seal: mutate, isPending, problem, reset };
}
