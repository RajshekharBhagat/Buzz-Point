// Works out every post's heat, votes and reply count again from the original
// votes, comments and visits. Needed once for old posts, and safe to run at any time.
//   npm run stats:check      only reports, changes nothing
//   npm run stats:rebuild    writes the numbers
import mongoose from "mongoose";
import { addHeat, WEIGHT } from "../src/lib/hive/heat.ts";

const apply = process.argv.includes("--apply");
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
await mongoose.connect(process.env.MONGODB_URI);
const { host, name, db } = mongoose.connection;
const posts = db.collection("posts");

// every vote and comment is read once, instead of searching them again for each post
const totals = new Map();
for await (const post of posts.find({}, { projection: { content: 0 } })) {
  const hotKey = addHeat(null, WEIGHT.post, post.createdAt.getTime());
  totals.set(String(post._id), { post, stats: { hotKey, upVotes: 0, downVotes: 0, score: 0, replyCount: 0 } });
}
for await (const vote of db.collection("votes").find({}, { projection: { post: 1, type: 1, updatedAt: 1 } })) {
  const stats = totals.get(String(vote.post))?.stats;
  if (!stats) continue;
  if (vote.type === "upVote") {
    stats.upVotes++;
    stats.hotKey = addHeat(stats.hotKey, WEIGHT.vote, vote.updatedAt.getTime());
  } else stats.downVotes++;
}
for await (const comment of db.collection("comments").find({}, { projection: { post: 1, createdAt: 1 } })) {
  const stats = totals.get(String(comment.post))?.stats;
  if (!stats) continue;
  stats.replyCount++;
  stats.hotKey = addHeat(stats.hotKey, WEIGHT.reply, comment.createdAt.getTime());
}
// visits are only in the activity log, which keeps a month. Older ones have cooled to nothing.
for await (const move of db.collection("events").find({ kind: "move", post: { $ne: null }, again: { $ne: true } })) {
  const stats = totals.get(String(move.post))?.stats;
  if (stats) stats.hotKey = addHeat(stats.hotKey, WEIGHT.move, move.at.getTime());
}

const updates = [];
for (const { post, stats } of totals.values()) {
  stats.score = stats.upVotes - stats.downVotes;
  const same = Object.keys(stats).every((k) => Math.abs((post[k] ?? NaN) - stats[k]) < 1e-3);
  if (!same) updates.push({ updateOne: { filter: { _id: post._id }, update: { $set: stats } } });
}
if (apply && updates.length) await posts.bulkWrite(updates, { ordered: false });
const checked = totals.size;
const wrong = updates.length;
console.log(`Database ${name} on ${host}: ${checked} posts checked, ${wrong} ${apply ? "updated" : "need updating"}`);
if (!apply && wrong) console.log("Nothing was changed. Run npm run stats:rebuild to write them.");
await mongoose.disconnect();
