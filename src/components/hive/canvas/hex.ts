export type Point = { x: number; y: number };
export type Direction = "left" | "right" | "up" | "down";

export const INK = "#2b1205";
export const HOT = "#d81e4a";
export const WAX = "#ffc61a";
export const WAX_LINE = "#f0b20a";
export const SQRT3 = Math.sqrt(3);

const CORNERS = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return [Math.cos(a), Math.sin(a)] as const;
});

export function addHex(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  CORNERS.forEach(([a, b], i) => (i ? g.lineTo(x + r * a, y + r * b) : g.moveTo(x + r * a, y + r * b)));
  g.closePath();
}

/** Cell centres from `from` outwards, where a cell is 1 unit from centre to corner. */
export function spiral(tall: boolean, count = 90, from: Point = { x: 0, y: 0 }): Point[] {
  const stretch = tall ? 0.85 : 1.45;
  const cells: (Point & { d: number })[] = [];
  for (let q = -14; q <= 14; q++) {
    for (let r = -14; r <= 14; r++) {
      const x = SQRT3 * (q + r / 2);
      const y = 1.5 * r;
      cells.push({ x, y, d: Math.hypot((x - from.x) / stretch, y - from.y) + Math.atan2(y, x) * 1e-3 });
    }
  }
  return cells.sort((a, b) => a.d - b.d).slice(0, count).map(({ x, y }) => ({ x, y }));
}

/** The middle of a patch and the six cells around it. */
export const FLOWER: Point[] = [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(([q, r]) => ({
  x: SQRT3 * (q + r / 2),
  y: 1.5 * r,
}));

/** Where the middle of each patch is. Every fourth cell leaves one free row around each patch, for its name.
 *  On a wide map they start between two rows, so that a few hives still fill it evenly. */
export const patchCentres = (tall: boolean, count: number): Point[] =>
  spiral(tall, count, tall ? undefined : { x: SQRT3 / 4, y: -0.75 }).map(({ x, y }) => ({ x: x * 4, y: y * 4 }));

const AIM: Record<Direction, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
};

/** The nearest cell in a direction, or null at the edge of the map. */
export function neighbour(cells: { id: string; at: Point }[], from: Point, direction: Direction): string | null {
  const aim = AIM[direction];
  let best: string | null = null;
  let low = Infinity;
  for (const { id, at } of cells) {
    const dx = at.x - from.x;
    const dy = at.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.01) continue;
    const straight = (dx * aim.x + dy * aim.y) / distance;
    if (straight < 0.45) continue;
    const cost = distance * (2 - straight);
    if (cost < low - 1e-6) {
      low = cost;
      best = id;
    }
  }
  return best;
}

const STOPS: [number, [number, number, number]][] = [
  [0, [245, 176, 8]],
  [0.4, [255, 132, 38]],
  [0.75, [232, 62, 62]],
  [1, [205, 20, 72]],
];

export function heatColour(warmth: number) {
  let i = 1;
  while (i < 3 && warmth > STOPS[i][0]) i++;
  const [a, from] = STOPS[i - 1];
  const [b, to] = STOPS[i];
  const k = Math.max(0, Math.min(1, (warmth - a) / (b - a)));
  return `rgb(${from.map((v, j) => Math.round(v + (to[j] - v) * k)).join(" ")})`;
}

export const textOnHeat = (warmth: number) => (warmth > 0.72 ? "#ffffff" : INK);
