// Makes "one vote per person per post" a database rule.
//   node --env-file=.env scripts/unique-votes.mjs           only reports, changes nothing
//   node --env-file=.env scripts/unique-votes.mjs --apply   removes older duplicates, then adds the indexes
import mongoose from "mongoose";

const apply = process.argv.includes("--apply");
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
await mongoose.connect(process.env.MONGODB_URI);
const { host, name } = mongoose.connection;
const votes = mongoose.connection.collection("votes");

const groups = await votes
  .aggregate([
    { $sort: { updatedAt: -1, _id: -1 } },
    { $group: { _id: { user: "$user", post: "$post" }, ids: { $push: "$_id" } } },
    { $match: { "ids.1": { $exists: true } } },
  ])
  .toArray();
const extra = groups.flatMap((g) => g.ids.slice(1)); // keep the newest vote

console.log(`Database ${name} on ${host}: ${await votes.countDocuments()} votes, ${extra.length} duplicates`);
if (apply) {
  if (extra.length) await votes.deleteMany({ _id: { $in: extra } });
  await votes.createIndex({ post: 1, user: 1 }, { unique: true });
  await votes.createIndex({ post: 1, updatedAt: -1 }); // for replay
  console.log(`Removed ${extra.length} duplicates and added the indexes`);
} else {
  console.log("Nothing was changed. Run again with --apply to fix this.");
}
await mongoose.disconnect();
