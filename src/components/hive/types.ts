import type { MapView, ReplayData } from "../../../types/hive-map";
import type { VoteType } from "../../../types/vote";

export type HiveMapViewProps = {
  view: MapView;
  isLive: boolean;
  isSample?: boolean;
  selectedId?: string | null;
  /** your bee goes to this post; pass it back in view.me.post */
  onMove(postId: string | null): void;
  onOpen(postId: string): void;
  onVote(postId: string, type: VoteType): void;
  loadReplay(): Promise<ReplayData>;
};
