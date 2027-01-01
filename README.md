# BuzzPoint

**A community you can watch being alive.** Every post is a cell in a honeycomb, every person is a bee, and every vote or reply heats a cell up.

[Open BuzzPoint](https://buzz-point.vercel.app), no sign-in needed to look around and vote.

![The map of all hives: a patch of honeycomb cells for each hive, with the ranked list beside it](docs/map.webp)

The people and posts in these pictures are made up.

## What you can do

- **See what is happening.** The home page is a map of all hives, each a patch of honeycomb with its hottest posts. Zoom into a hive to open it, and zoom out to come back.
- **Read it the normal way.** Switch to the list for Hot, New and Top, search, and endless scroll. Everything around it stays where it was.
- **Seal a chat into a post.** Pick the good messages, and everyone quoted gets the credit.
- **Join in as a guest.** Visitors get a made-up name and can move around and vote.

![The same posts as a list, in the same frame as the map](docs/list.webp)

## How it works

**Heat in one number.** A post's heat halves every 2.5 hours. Because everything cools at the same rate, the order of posts never changes just because time passes. So each post stores one sort key that only changes when something happens to it, and the database can index it:

```
hotKey = log2(heat at time t) + t / 2.5 hours
```

There is no job that recalculates scores. See [`src/lib/hive/heat.ts`](src/lib/hive/heat.ts).

**Live without a live server.** The first version had a separate Socket.IO server. Now an open page asks "I'm here, what's new?": every 2 seconds in chat and every 5 on the map, and never in a hidden tab. That suits a small site on serverless hosting. A busy product should use a push service instead.

**Votes that count once.** One vote per person per post is a rule in the database, and counts change in a single step, so simultaneous clicks cannot break them.

The plan, the decisions and what was left out are in [`docs/PLAN.md`](docs/PLAN.md).

## Measured

| What | Result | Where |
|---|---|---|
| Posts read to find a page of 10 | 11 of 3,000 | local MongoDB |
| One page of the feed, 3,000 posts | 11 ms median | production build, local MongoDB |
| Map with 3,000 made-up posts and 2,400 people | 135 to 144 fps | development build, desktop Chrome, 144 Hz screen |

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
