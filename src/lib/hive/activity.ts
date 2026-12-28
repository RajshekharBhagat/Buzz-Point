import type { PipelineStage, Types } from "mongoose";
import EventModel, { ActivityEvent } from "@/models/Event.model";
import PostModel from "@/models/Post.model";
import { eventKey, HALF_LIFE_MS, WEIGHT } from "./heat";

type Id = Types.ObjectId | string;
type Counts = { upVotes: number; downVotes: number };
type Change = {
  up?: number;
  down?: number;
  replies?: number;
  warm?: { weight: number; at: number };
  cool?: { weight: number; at: number };
};

const current = (field: string) => ({ $ifNull: [field, 0] });

/**
 * Updates a post's stored numbers inside the database, in one step, so two
 * people acting at the same moment cannot overwrite each other.
 * Taking back a vote waits a moment if that vote is still being counted by
 * another request; otherwise the count would stop at zero and then go up.
 * The heat formulas are addHeat and removeHeat from ./heat, written for MongoDB.
 */
export async function changePost(postId: Id, change: Change) {
  const stages: PipelineStage[] = [
    {
      $set: {
        upVotes: { $max: [0, { $add: [current("$upVotes"), change.up ?? 0] }] },
        downVotes: { $max: [0, { $add: [current("$downVotes"), change.down ?? 0] }] },
        replyCount: { $max: [0, { $add: [current("$replyCount"), change.replies ?? 0] }] },
        // posts from before hot keys existed start with the heat of being posted
        hotKey: {
          $ifNull: [
            "$hotKey",
            { $add: [Math.log2(WEIGHT.post), { $divide: [{ $toLong: "$createdAt" }, HALF_LIFE_MS] }] },
          ],
        },
      },
    },
    { $set: { score: { $subtract: ["$upVotes", "$downVotes"] } } },
  ];
  if (change.warm) {
    const key = eventKey(change.warm.weight, change.warm.at);
    const top = { $max: ["$hotKey", key] };
    stages.push({
      $set: {
        hotKey: {
          $add: [
            top,
            {
              $log: [
                {
                  $add: [
                    { $pow: [2, { $subtract: ["$hotKey", top] }] },
                    { $pow: [2, { $subtract: [key, top] }] },
                  ],
                },
                2,
              ],
            },
          ],
        },
      },
    } as PipelineStage);
  }
  if (change.cool) {
    const key = eventKey(change.cool.weight, change.cool.at);
    stages.push({
      $set: {
        hotKey: {
          $add: [
            "$hotKey",
            { $log: [{ $max: [{ $subtract: [1, { $pow: [2, { $subtract: [key, "$hotKey"] }] }] }, 1e-9] }, 2] },
          ],
        },
      },
    } as PipelineStage);
  }
  const update = (counted: object) =>
    PostModel.findOneAndUpdate({ _id: postId, ...counted }, stages as never, {
      new: true,
      timestamps: false,
      projection: { upVotes: 1, downVotes: 1, hive: 1 },
    }).lean<(Counts & { hive: Types.ObjectId }) | null>();

  const counted = {
    ...((change.up ?? 0) < 0 && { upVotes: { $gte: 1 } }),
    ...((change.down ?? 0) < 0 && { downVotes: { $gte: 1 } }),
    // the vote's heat is part of the post's, so the post cannot be colder
    ...(change.cool && { hotKey: { $gte: eventKey(change.cool.weight, change.cool.at) - 1e-6 } }),
  };
  if (Object.keys(counted).length) {
    for (let tries = 0; tries < 10; tries++) {
      const post = await update(counted);
      if (post) return post;
      await new Promise((done) => setTimeout(done, 40));
    }
  }
  return update({});
}

/** Writes to the activity log. Losing a line only affects replay, so it never fails the request. */
export async function logEvent(event: { [K in keyof ActivityEvent]: ActivityEvent[K] | string }) {
  try {
    await EventModel.create(event);
  } catch (error) {
    console.error("Failed to log activity: ", error);
  }
}
