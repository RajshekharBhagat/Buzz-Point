# BuzzPoint: the living hive

**Goal:** turn BuzzPoint from a Reddit-style student project into a portfolio piece with one idea people remember: *a community you can watch being alive*.

**Who it is for:** recruiters and developers who arrive from the portfolio and stay about a minute. Few will sign in, and there will rarely be two of them at once. Every decision below follows from that.

Everything lives in this one repo and runs on Vercel. Work happens on the `hive-map` branch.

## What a visitor must get in 60 seconds

1. The site opens on the map, without a sign-in.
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
| The home page is the map of all Hives | It is the idea people should remember, so it comes first. The list is one click away. |
| No sample activity | The site only shows real posts and people, even while there are few. |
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

The vote and reply counts are stored on the post too. The feed used to ask for every vote of every post separately.

### Replay
Send the state 24 hours ago plus that day's events. The browser plays them, with hourly snapshots so a time jump never starts from the beginning.

### Live updates, without a live server
While a page is visible it asks the app "I'm here, what's new?": every 2 seconds in chat, every 10 seconds otherwise. The answer holds only what changed, plus who is online. A hidden tab stops asking. After a lost connection, the next question fetches whatever was missed.

This replaced a separate Socket.IO server on Render, whose free plan sleeps and is slow to wake.

| Option | Why not |
|---|---|
| Separate socket server | A second repo and host; the free one sleeps. |
| WebSockets on Vercel | Free-plan connections close after 5 minutes, an idle open tab uses up the memory allowance, and sharing messages between instances needs Redis. |
| Hosted service (Ably, Pusher) | Good, and the next step if 2 seconds ever feels slow. It would only say "something changed"; the same request would fetch it, so little code changes. |

Cost: one open chat tab makes about 1,800 requests an hour. Vercel's free plan includes 1 million a month, so roughly 550 hours of open chat. Fine for a portfolio, wrong for a busy product.

## Phases

Each phase ends with something that works and can be merged alone.

### Phase 1: make it safe and correct
- [x] Public feed no longer returns author emails
- [x] Image upload requires sign-in (it accepted anyone)
- [x] Link preview requires sign-in and refuses private network addresses
- [x] Every route checks its input
- [x] New usernames are not built from the email address
- [x] Accounts without a profile picture get a working session
- [x] Sign-up page works
- [x] Voting: a second simultaneous vote cannot count
- [x] Online count goes down when someone leaves (within 25 seconds)
- [x] Chat and online count run inside this app; the socket server is no longer used
- [x] Chat shows names, not pieces of a database ID
- [x] Chat catches up after a lost connection
- [x] Chat messages have a length limit and a rate limit

**Checked:** type check, production build, 47 API checks and two real browsers chatting, all on a throwaway local database. A message reached the other person in about 2.5 seconds.

### Phase 2: the engine
- [x] `src/lib/hive/`: heat, ranking, snapshots and replay as plain functions with no React and no database
- [x] Unit tests, including "a time jump equals replaying from the start"
- [x] `Event` collection; `hotKey`, `upVotes`, `downVotes`, `score` and `replyCount` on posts, with indexes
- [x] Votes, comments and posts write their event
- [x] Script that fills these fields for existing posts, with a dry-run mode
- [x] Feed sorts by Hot, New and Top, and pages by cursor so posts are not repeated or skipped

**Done when:** the feed is correct in all three orders on a database with 3,000 generated posts, and the measured query time is written here.

**Checked:** 3,000 generated posts with 28,879 votes and 8,597 comments, on a local throwaway database. All three orders were right across every page, with nothing repeated or skipped. A page of 10 took about 40 ms (median, including the web server), and about 50 ms after 750 posts. The database read 11 posts to find 10. After votes, switches, 15 simultaneous clicks and replies, the stored numbers matched a rebuild from scratch. The feed makes 1 request per page; it used to make one or more per post.

### Phase 3: list view and new look
- [x] New visual identity from the prototype (marigold, ink, crimson, pixel type)
- [x] List view for a Hive: Hot, New, Top, search, inline voting, endless scroll
- [x] Post panel that opens beside the list and also works as its own page and link
- [x] Phone layout

**Done when:** a visitor can use the whole site without ever opening the map.

### Phase 4: the map and guests
- [x] Map component using the Phase 2 engine, with the ranked list beside it
- [x] Guests: a signed cookie, a made-up name, a bee; can move and vote, with rate limits
- [x] Bee positions in the same "what's new?" request
- [x] One sample hive with labelled sample activity, at `/demo`
- [x] Keyboard use, screen-reader route through the list, reduced motion

**Done when:** two browsers see each other's bees move, and when the map cannot load, the page offers the demo.

### Phase 5: the memorable parts
- [x] Replay the day
- [x] Seal chat messages into a post, with credit to everyone quoted
- [x] "Busy day" demo with thousands of simulated posts and people

**Done when:** all five points under "60 seconds" work on a phone and a laptop.

**Checked (phases 3 to 5):** production build; 51 unit tests; API checks on a throwaway local database; Chrome as a guest, as a member and at phone size: opening posts on the map, voting from map and list, two people seeing each other counted, replay, chat, sealing, the demo and its busy day. No console errors.

**Not checked:** real phones, Safari and Firefox, a screen reader, real Google sign-in and image upload.

### Phase 6: portfolio
- [ ] Load test of the live site with many visitors at once. Only ordinary response times were measured, see below.
- [x] README with a picture, the idea and how to run it
- [x] Case study: "I rebuilt my student project", before and after
- [x] New cover, stills and film
- [x] Correct the earlier claims: not every route used Zod, and votes and the feed were not live

## Not doing
Notifications, moderation tools, dark mode, AI summaries, WebSockets, Redis, and more than 19 Hives on the map at once.

## Live since 1 January 2027
- The database was prepared: 12 votes, no duplicates, nothing deleted, vote indexes added, numbers of all 4 posts rebuilt.
- The server ran in Washington while the database is in Mumbai. `vercel.json` now runs it in Mumbai. Measured from India, the feed went from a median of 0.72 s to about 0.25 s and the map data from 0.92 s to about 0.2 to 0.3 s.
- The first two requests on a new server once took about 10 seconds. Most likely the connection to the database failed and the queries waited for it, which takes 10 seconds to give up. Now requests share one connection attempt, and a failed one is reported at once and tried again by the next request.
- The Render server and the `buzz-point-socket-server` repo are no longer used.

## The home page became the map, and the demo was removed
- `/` is the map of all Hives and `/?view=list` is the list. `/demo` leads home.
- Every Hive is a patch of seven cells with its hottest posts and its name. A Hive keeps its place while the map is open.
- Zooming into a patch opens that Hive. Zooming out past the edge, or the button "All hives", leads back.
- At most 19 Hives: those with the hottest posts first, then the biggest. The others are reached through the list and search.
- Cells show the first picture that was uploaded with a post, as a small copy made by `/api/picture`. Next.js sends animations in full size, and one was 3 MB.

## One frame for every view, and no replay
- Map, list and chat share the same top, title line, side panel and rows, so switching views moves nothing. The shared parts are `Toolbar`, `PlaceBar`, `BesideList`, `HeatCell`, `VoteButton` and `SortTabs`.
- The replay was removed: with few posts there was nothing to see, and it took the bottom of the map. Its activity log went with it. Lines already in the `events` collection delete themselves after 30 days. The code is in git before this change.
- No dead ends: an empty Hive keeps its map, and zooming out leads back to all Hives also while a post is open. A map that is loading or failed still has the "All hives" button.

## Needs a decision
1. **Existing usernames** are the first part of people's email addresses. Renaming them breaks old `/u/...` links.
2. **Preview deployments** may use the live database. Check this in Vercel.

## Rules while building
- Never test against the live database. Use a local one with made-up people.
- Small commits, one purpose each. `main` stays deployable.
- Only claim what was measured.
