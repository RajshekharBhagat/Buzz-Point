import type { MapView } from "../../../../types/hive-map";
import { addHeat, WEIGHT } from "../heat";

/** What the server sends for a hive with this many posts, older and cooler one by one. */
export const madeUpView = (now: number, count = 30): MapView => ({
  now,
  hive: { _id: "f".repeat(24), name: "pixelart" },
  me: { id: "me", name: "You", guest: true, post: null },
  posts: Array.from({ length: count }, (_, i) => {
    const createdAt = now - (i + 1) * 40 * 60_000;
    const upVotes = (i * 7) % 11;
    return {
      _id: i.toString(16).padStart(24, "a"),
      title: `Post ${i}`,
      author: "maya",
      image: null,
      hotKey: addHeat(null, WEIGHT.post, createdAt),
      upVotes,
      downVotes: i % 3,
      userVote: null,
      replyCount: i % 4,
      createdAt: new Date(createdAt).toISOString(),
    };
  }),
  bees: [],
  online: 1,
});
