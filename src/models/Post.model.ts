import mongoose, { Types, Schema, Document } from "mongoose";
import './Comment.model'
import './Hives.model'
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
  commentCount?: number;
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
  },
  {
    timestamps: true,
  }
);

const PostModel =
  mongoose.models.Post || mongoose.model<Post>("Post", PostSchema);
export default PostModel;
