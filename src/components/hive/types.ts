import type { MapView } from "../../../types/hive-map";
import type { VoteType } from "../../../types/vote";

export type HiveMapViewProps = {
  view: MapView;
  isLive: boolean;
  selectedId?: string | null;
  /** your bee goes to this post; pass it back in view.me.post */
  onMove(postId: string | null): void;
  onOpen(postId: string): void;
  onVote(postId: string, type: VoteType): void;
  /** on the map of the hives: open this hive */
  onEnter?(hive: string): void;
  /** in a hive: back to the map of the hives */
  onLeave?(): void;
  /** you may go to this map soon: a hive, or "" for the map of the hives */
  onNear?(map: string): void;
  /** the map you came from by zooming, see SceneData */
  from?: string | null;
  /** shown over the honeycomb while there is nothing on it */
  empty?: React.ReactNode;
};
