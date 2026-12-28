import { Types } from "mongoose";
import CommentModel, { Comment } from "@/models/Comment.model";
import EventModel, { ActivityEvent } from "@/models/Event.model";
import PostModel from "@/models/Post.model";
import PresenceModel, { Presence } from "@/models/Presence.model";
import VoteModel, { Vote } from "@/models/Vote.model";
import type { ReplayData } from "../../../types/hive-map";
import { addHeat, WEIGHT } from "./heat";
import { hotNewAndTop } from "./mapPosts";
import { buildReplay, LogLine } from "./replayData";
import { ONLINE_MS } from "./seats";

const DAY_MS = 24 * 60 * 60 * 1000;
// The map shows about 40 posts. Posts only change places when something happens
// to them, so everything that was on the map today is still near the top now.
const POSTS = 120;
const EVENTS = 3000;

type FoundPost = {
  _id: Types.ObjectId;
  title: string;
  author: Types.ObjectId;
  createdAt: Date;
  hotKey?: number;
  upVotes?: number;
  replyCount?: number;
};

export async function loadReplay(hiveId: string): Promise<ReplayData> {
  const end = Date.now();
  const dayAgo = new Date(end - DAY_MS);
  const found = await PostModel.aggregate<FoundPost>(hotNewAndTop(hiveId, POSTS));
  const posts = [...new Map(found.map((post) => [String(post._id), post])).values()];
  const ids = posts.map((post) => post._id);

  // one row more than fits tells us that there is more
  const [votes, replies, log, left] = await Promise.all([
    VoteModel.find({ post: { $in: ids }, type: "upVote", updatedAt: { $gte: dayAgo } })
      .select("user post updatedAt")
      .sort({ updatedAt: -1 })
      .limit(EVENTS + 1)
      .lean<Pick<Vote, "user" | "post" | "updatedAt">[]>(),
    CommentModel.find({ post: { $in: ids }, createdAt: { $gte: dayAgo } })
      .select("author post createdAt")
      .sort({ createdAt: -1 })
      .limit(EVENTS + 1)
      .lean<Pick<Comment, "author" | "post" | "createdAt">[]>(),
    EventModel.find({ hive: hiveId, at: { $gte: dayAgo }, kind: { $in: ["unvote", "move", "chat"] } })
      .sort({ at: -1 })
      .limit(EVENTS + 1)
      .lean<ActivityEvent[]>(),
    PresenceModel.find({
      hive: hiveId,
      seenAt: { $gte: dayAgo },
      post: { $ne: null },
      seatAt: { $lt: new Date(end - ONLINE_MS) },
    })
      .select("user seatAt")
      .limit(EVENTS)
      .lean<Pick<Presence, "user" | "seatAt">[]>(),
  ]);

  // where a list was cut off, nothing older than its last row is known
  const cuts = [votes.map((v) => v.updatedAt), replies.map((r) => r.createdAt), log.map((l) => l.at)]
    .filter((times) => times.length > EVENTS)
    .map((times) => times[EVENTS].getTime() + 1);
  const start = Math.max(dayAgo.getTime(), ...cuts);

  return buildReplay(
    {
      posts: posts.map((post) => ({
        _id: String(post._id),
        title: post.title,
        author: String(post.author),
        createdAt: post.createdAt.getTime(),
        hotKey: post.hotKey ?? addHeat(null, WEIGHT.post, post.createdAt.getTime()),
        upVotes: post.upVotes ?? 0,
        replyCount: post.replyCount ?? 0,
      })),
      votes: votes.map((v) => ({ actor: String(v.user), post: String(v.post), at: v.updatedAt.getTime() })),
      replies: replies.map((r) => ({ actor: String(r.author), post: String(r.post), at: r.createdAt.getTime() })),
      log: [
        ...log.map((line) => ({
          kind: line.kind as LogLine["kind"],
          actor: String(line.actor),
          post: line.post ? String(line.post) : null,
          at: line.at.getTime(),
          since: line.since?.getTime(),
          again: line.again,
        })),
        // closing the page is not in the log yet for people who have not come back
        ...left.map((row) => ({ kind: "move" as const, actor: String(row.user), post: null, at: row.seatAt!.getTime() })),
      ],
    },
    start,
    end,
    EVENTS
  );
}
