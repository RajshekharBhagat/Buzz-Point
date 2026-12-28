# BuzzPoint: the living hive

**Goal:** turn BuzzPoint from a Reddit-style student project into a portfolio piece with one idea people remember: *a community you can watch being alive*.

**Who it is for:** recruiters and developers who arrive from the portfolio and stay about a minute. Few will sign in, and there will rarely be two of them at once. Every decision below follows from that.

**Try the idea first:** open `prototype/index.html` in a browser. It has no server and uses made-up people.

Work happens on the `hive-map` branch of both repos: `Buzz-Point` (web app) and `buzz-point-socket-server` (live server).

## What a visitor must get in 60 seconds

1. The Hive opens without a sign-in, already moving.
2. They can read posts the normal way: a ranked list beside the map, or a full scrolling list view.
3. They can take part: move around as a bee, and vote.
4. They can press Replay and watch the last 24 hours in 20 seconds.
5. They can turn chat messages into a post.

## Design decisions

| Decision | Why |
|---|---|
| The map is for seeing what is happening. The list is for finding and reading. | A map has no "top of the page". On phones the list comes first. |
| At most 40 posts on the map, plus the top 3 of the current ranking | More than that is unreadable. Everything else is in the list and search. |
| Hot, New and Top, with Hot as the default | People already know them. |
| The list order holds still while someone is reading it | Rows that jump under the mouse cause wrong clicks. |
| A few bees per cell, then a count | Thousands of bees are noise, and slow to draw. |
| Sample activity is always labelled as sample | An empty Hive looks dead, and pretending the people are real would be dishonest. |
| What a guest types is visible only to that guest | The site is public. Nobody is there to moderate anonymous text. |

## How it works

### One activity log
Every post, vote, reply, move and chat message is also written as one small event:

`{ hive, kind, post, actor, at }`

The map, the heat and the replay all read these events. Existing collections stay the source for content (post text, comments).

### Heat, and sorting by it
A post's heat goes up with each event and halves every 2.5 hours (post 4, reply 2, vote 1.1, visit 0.35).

Because every post cools at the same rate, their **order never changes just because time passes**. So each post stores one number that needs no refresh:

`hotKey = log2(heat) + (time of last event / 2.5 hours)`

It is updated only when something happens to that post. MongoDB can index it, so "hottest 40 posts in this Hive" stays a quick lookup with millions of posts. The heat shown on screen is `2 ^ (hotKey - now / 2.5 hours)`.

`voteCount` and `replyCount` are stored on the post too. Today the feed asks for every vote of every post separately.

### Replay
Send the state 24 hours ago plus that day's events. The browser plays them, with hourly snapshots so a time jump never starts from the beginning.

### Live updates
The live server groups changes and sends them four times a second, only to people with that Hive open. If the live server is asleep or down, the page still works from normal requests and shows sample activity.

## Phases

Each phase ends with something that works and can be merged alone.

### Phase 1: make it safe and correct
- [ ] Public feed no longer returns author emails
- [ ] Image upload requires sign-in (it accepted anyone)
- [ ] Link preview requires sign-in and refuses private network addresses
- [ ] Every route checks its input
- [ ] New usernames are not built from the email address
- [ ] Accounts without a profile picture get a working session
- [ ] Live-server tokens expire
- [ ] Sign-up page works
- [ ] Voting: a second simultaneous vote cannot count (needs the index in "Needs a decision")
- [ ] Online count goes down when someone closes the tab
- [ ] Chat shows names, not pieces of a database ID
- [ ] Chat rejoins after a lost connection
- [ ] Chat messages have a length limit and a rate limit

**Done when:** type check and build pass, and the live server passes a test with several connected users on a local database.

### Phase 2: the engine
- [ ] `src/lib/hive/`: heat, ranking, snapshots and replay as plain functions with no React and no database
- [ ] Unit tests, including "a time jump equals replaying from the start"
- [ ] `Event` collection; `hotKey`, `voteCount`, `replyCount` and `lastActivityAt` on posts, with indexes
- [ ] Votes, comments and posts write their event
- [ ] Script that fills these fields for existing posts, with a dry-run mode
- [ ] Feed sorts by Hot, New and Top, and pages by cursor so posts are not repeated or skipped

**Done when:** the feed is correct in all three orders on a database with 3,000 generated posts, and the measured query time is written here.

### Phase 3: list view and new look
- [ ] New visual identity from the prototype (marigold, ink, crimson, pixel type)
- [ ] List view for a Hive: Hot, New, Top, search, inline voting, endless scroll
- [ ] Post panel that opens beside the list and also works as its own page and link
- [ ] Phone layout

**Done when:** a visitor can use the whole site without ever opening the map.

### Phase 4: the map and guests
- [ ] Map component using the Phase 2 engine, with the ranked list beside it
- [ ] Guests: a signed cookie, a made-up name, a bee; can move and vote, with rate limits
- [ ] Live presence and grouped updates from the live server
- [ ] One sample Hive (`h/pixelart`) with labelled sample activity
- [ ] Keyboard use, screen-reader route through the list, reduced motion

**Done when:** two browsers see each other's bees move, and the page still works with the live server switched off.

### Phase 5: the memorable parts
- [ ] Replay the day
- [ ] Seal chat messages into a post, with credit to everyone quoted
- [ ] "Busy day" demo with thousands of simulated posts and people

**Done when:** all five points under "60 seconds" work on a phone and a laptop.

### Phase 6: portfolio
- [ ] Load test of the real server; write down the real numbers
- [ ] README with a picture, the idea and how to run it
- [ ] Case study: "I rebuilt my student project", before and after
- [ ] New cover, stills and film
- [ ] Correct today's claims: not every route used Zod, and votes and the feed were not live

## Not doing
Notifications, moderation tools, dark mode, AI summaries, several live servers with Redis, and the "All hives" world map. The prototype shows the world map; the real app will not have enough Hives to need it.

## Needs a decision
1. **Unique vote index on the live database.** It fails if duplicate votes already exist, so they have to be counted first and removed.
2. **Existing usernames** are the first part of people's email addresses. Renaming them breaks old `/u/...` links.
3. **Preview deployments** may use the live database. Check this in Vercel before Phase 2 changes any data.

## Rules while building
- Never test against the live database. Use a local one with made-up people.
- Small commits, one purpose each. `main` stays deployable.
- Only claim what was measured.
