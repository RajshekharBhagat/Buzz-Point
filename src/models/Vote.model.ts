import { Document } from "mongodb";
import mongoose, { Schema, Types } from "mongoose";

export interface Vote extends Document {
    user: Types.ObjectId;
    post: Types.ObjectId;
    type: 'upVote' | 'downVote';
    createdAt: Date;
    updatedAt: Date;
};

const VoteSchema = new Schema<Vote>({
    user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    post: {
        type: Schema.Types.ObjectId,
        ref: 'Post',
        required: true,
    },
    type: {
        type: String,
        enum: ['upVote','downVote'],
        required: true,
    },
    
// The indexes are added by scripts/unique-votes.mjs, after old duplicates are removed.
},{timestamps: true, autoIndex: false})

// post first, so all votes of a post can be found quickly too
VoteSchema.index({post: 1, user: 1},{unique: true});
// one day of votes, for replay
VoteSchema.index({post: 1, updatedAt: -1});

const VoteModel = mongoose.models.Vote || mongoose.model<Vote>('Vote',VoteSchema);
export default VoteModel;