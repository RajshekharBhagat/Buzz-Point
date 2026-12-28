/**
 * Chooses which posts are on the map and gives each a cell.
 *
 * A post keeps its cell for as long as it stays, and it only leaves when it is
 * clearly outranked. Otherwise posts of nearly equal heat would keep swapping.
 *
 * @param cells  the current map: a post id or null for every cell
 * @param ranked post ids, hottest first
 * @param keep   posts that must be on the map, such as the one being read
 */
export function assignCells(
  cells: readonly (string | null)[],
  ranked: readonly string[],
  { limit = 40, margin = 14, keep = [] as readonly string[] } = {}
): (string | null)[] {
  const rank = new Map(ranked.map((id, i) => [id, i]));
  const next = new Set(keep.slice(0, limit));
  const top = ranked.slice(0, limit);
  const staying = cells
    .filter((id): id is string => id !== null && (rank.get(id) ?? Infinity) < limit + margin)
    .sort((a, b) => rank.get(a)! - rank.get(b)!);

  for (const id of staying) if (next.size < limit) next.add(id);
  // the top quarter always gets in, replacing the coldest that may leave
  const must = new Set(top.slice(0, Math.ceil(limit / 4)));
  for (const id of top) {
    if (next.has(id)) continue;
    if (next.size >= limit) {
      if (!must.has(id)) continue;
      const out = [...next]
        .filter((x) => !keep.includes(x) && !must.has(x))
        .sort((a, b) => (rank.get(b) ?? Infinity) - (rank.get(a) ?? Infinity))[0];
      if (!out) continue;
      next.delete(out);
    }
    next.add(id);
  }

  const result = cells.map((id) => (id !== null && next.has(id) ? id : null));
  const placed = new Set(result);
  for (const id of next) {
    if (placed.has(id)) continue;
    const free = result.indexOf(null);
    if (free === -1) result.push(id);
    else result[free] = id;
  }
  return result;
}
