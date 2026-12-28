/** Someone counts as here until they have been silent this long. */
export const ONLINE_MS = 25_000;

type Seat = { post?: unknown; seatAt?: Date };
type Move = { post: string | null; at: number };

/** The cell someone is on now, or null if they left it, for example by closing the map but not the chat. */
export const seatNow = (row: Seat | null, now: number) =>
  row?.post && row.seatAt && row.seatAt.getTime() > now - ONLINE_MS ? String(row.post) : null;

/**
 * What to write in the log when someone says where they are.
 * Nobody tells the server when they close the page. So when a person comes
 * back, the log first says that they left, at the last moment they were seen.
 */
export function movesTo(post: string | null, before: Seat | null, now: number): Move[] {
  const was = seatNow(before, now);
  const moves: Move[] = [];
  if (before?.post && before.seatAt && !was) moves.push({ post: null, at: before.seatAt.getTime() });
  if (post !== was) moves.push({ post, at: now });
  return moves;
}
