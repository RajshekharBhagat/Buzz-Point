# BuzzPoint

**A community you can watch being alive.** Every post is a cell in a honeycomb, every person is a bee, and every vote or reply heats a cell up.

[Open BuzzPoint](https://buzz-point.vercel.app), no sign-in needed to look around and vote.

![The map of all hives: a patch of honeycomb cells for each hive, with the ranked list beside it](docs/map.webp)

The people and posts in these pictures are made up.

## What you can do

- **See what is happening.** The home page is a map of all hives, each a patch of honeycomb with its hottest posts. Zoom into a hive to open it, and zoom out to come back.
- **Read it the normal way.** Hot, New and Top, search, and an endless list. On every screen size.
- **Replay the day.** The last 24 hours in 20 seconds, or drag to any moment.
- **Seal a chat into a post.** Pick the good messages, and everyone quoted gets the credit.
- **Join in as a guest.** Visitors get a made-up name and can move around and vote.

![Replaying the day: an earlier moment, with fewer cells](docs/replay.webp)

## How it works

**Heat in one number.** A post's heat halves every 2.5 hours. Because everything cools at the same rate, the order of posts never changes just because time passes. So each post stores one sort key that only changes when something happens to it, and the database can index it:

```
hotKey = log2(heat at time t) + t / 2.5 hours
```

There is no job that recalculates scores. See [`src/lib/hive/heat.ts`](src/lib/hive/heat.ts).

**Replay that can jump.** The browser gets the hive as it was 24 hours ago and everything since. It keeps a copy of every hour, so a jump replays a short stretch and never the whole day. A test checks that jumping gives the same result as playing from the start. See [`src/lib/hive/replay.ts`](src/lib/hive/replay.ts).

**Live without a live server.** The first version had a separate Socket.IO server. Now an open page asks "I'm here, what's new?": every 2 seconds in chat and every 5 on the map, and never in a hidden tab. That suits a small site on serverless hosting. A busy product should use a push service instead.

**Votes that count once.** One vote per person per post is a rule in the database, and counts change in a single step, so simultaneous clicks cannot break them.

The plan, the decisions and what was left out are in [`docs/PLAN.md`](docs/PLAN.md).

## Measured

| What | Result | Where |
|---|---|---|
| Posts read to find a page of 10 | 11 of 3,000 | local MongoDB |
| One page of the feed, 3,000 posts | 11 ms median | production build, local MongoDB |
| Map with 3,000 made-up posts and 2,400 people | 135 to 144 fps | development build, desktop Chrome, 144 Hz screen |
| Replay jump, until it is on screen | 13 ms median, 26 ms worst | same |

## Built with

Next.js 15, React 19, TypeScript, MongoDB with Mongoose, NextAuth, React Query, EditorJS, UploadThing, Tailwind CSS and Vitest. The map is drawn on a plain canvas, without a graphics library.

## Run it

You need Node 22 and a MongoDB database. Create a `.env` file:

```
MONGODB_URI=
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
UPLOADTHING_TOKEN=
```

```bash
npm install
npm run dev
npm test
```
