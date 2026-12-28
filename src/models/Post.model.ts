import mongoose, { Types, Schema, Document } from "mongoose";
import './Comment.model'
import './Hives.model'
import { addHeat, WEIGHT } from "@/lib/hive/heat";
import { User } from "./User.model";
import { Comment } from "./Comment.model";
import { Hive } from "./Hives.model";

export type ExtendedPost = Post & {
  author: User,
  comments: Comment[],
  hive: Hive,
}

// Type for populated post data from database queries
export type PopulatedPost = {
  _id: string;
  title: string;
  content: any;
  createdAt: Date;
  updatedAt: Date;
  author: {
    _id: string;
    name: string;
    username: string;
    image: string;
  };
  hive: {
    _id: string;
    name: string;
  };
  comments: string[]; // ObjectIds as strings
  upVotes: number;
  downVotes: number;
  replyCount: number;
  userVote: "upVote" | "downVote" | null;
}

// Type for posts returned from API (JSON serialized)
export type ApiPost = {
  _id: string;
  title: string;
  content: any;
  createdAt: string;
  updatedAt: string;
  author: {
    _id: string;
    name: string;
    username: string;
    image: string;
  };
  hive: {
    _id: string;
    name: string;
  };
  comments: string[];
  upVotes: number;
  downVotes: number;
  replyCount: number;
  userVote: "upVote" | "downVote" | null;
}

export interface Post extends Document {
  _id: Types.ObjectId;
  title: string;
  content: any;
  createdAt: Date;
  updatedAt: Date;
  hive: Types.ObjectId;
  author: Types.ObjectId;
  comments: Types.ObjectId[];
  /** See src/lib/hive/heat.ts */
  hotKey: number;
  upVotes: number;
  downVotes: number;
  /** upVotes - downVotes */
  score: number;
  replyCount: number;
}

export const PostSchema = new Schema<Post>(
  {
    title: {
      type: String,
      required: true,
    },
    content: {
      type: Schema.Types.Mixed,
      required: true,
    },
    hive: {
      type: Schema.Types.ObjectId,
      ref: "Hive",
      required: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    comments: [
      {
        type: Types.ObjectId,
        ref: "Comment",
      },
    ],
    hotKey: {
      type: Number,
      default: () => addHeat(null, WEIGHT.post, Date.now()),
    },
    upVotes: { type: Number, default: 0 },
    downVotes: { type: Number, default: 0 },
    score: { type: Number, default: 0 },
    replyCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// one hive, and all hives, in each order
for (const field of ["hotKey", "createdAt", "score"]) {
  PostSchema.index({ hive: 1, [field]: -1, _id: -1 });
  PostSchema.index({ [field]: -1, _id: -1 });
}
PostSchema.index({ author: 1, createdAt: -1, _id: -1 });

const PostModel =
  mongoose.models.Post || mongoose.model<Post>("Post", PostSchema);
export default PostModel;
