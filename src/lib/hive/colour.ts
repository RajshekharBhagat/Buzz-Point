const STOPS: [number, number[]][] = [
  [0, [245, 176, 8]],
  [0.4, [255, 132, 38]],
  [0.75, [232, 62, 62]],
  [1, [205, 20, 72]],
];

/** Marigold when cold, crimson when hot. `warmth` runs from 0 to 1. */
export function heatColour(warmth: number) {
  const at = Math.min(1, Math.max(0, warmth));
  const i = Math.max(1, STOPS.findIndex(([stop]) => at <= stop));
  const [from, a] = STOPS[i - 1];
  const [to, b] = STOPS[i];
  const share = (at - from) / (to - from);
  return `rgb(${a.map((value, j) => Math.round(value + (b[j] - value) * share)).join(" ")})`;
}

/** Ink on the lighter cells, white on the red ones. */
export const textOnHeat = (warmth: number) => (warmth > 0.72 ? "#ffffff" : "#2b1205");

export function heatWord(warmth: number) {
  if (warmth > 0.75) return "Hot";
  if (warmth > 0.4) return "Warm";
  if (warmth > 0.1) return "Cooling";
  return "Cold";
}
