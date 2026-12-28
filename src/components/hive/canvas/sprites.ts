import { hash, random } from "@/lib/hive/random";
import type { Picture } from "@/lib/hive/picture";
import { INK } from "./hex";

const COLOURS: Record<string, string> = {
  o: INK, r: "#d81e4a", w: "#ffffff", c: "#ffe2bd", b: "#59606e",
  g: "#bfe9ee", L: "#17a58b", p: "#ff8fa3", y: "#ffd84d", h: "#5b3bd1",
};

// background, then the left half of the drawing; the right half is its mirror image
const CHARACTERS: Partial<Record<Picture, [string, string]>> = {
  mushroom: ["#8fd3c4", "....oo|..oorr|.orrww|.orrww|orwrrr|orwwrr|oorrrr|.ooooo|...occ|...occ|...occ|....oo"],
  potion: ["#f7a6b4", "....oo|....oc|....oc|...ogg|..oggg|.ogggg|oggggg|oLLLLL|oLLwLL|oLLLLL|.oLLLL|..oooo"],
  ghost: ["#4b3a8c", "...ooo|..owww|.owwww|owwwww|owwoww|owwoww|owwwww|owpwwo|owwwww|owwwww|owowwo|.o.oo."],
  ghosthat: ["#ef6a3a", "...hhh|...hhh|...yyy|.hhhhh|.owwww|owwoww|owwoww|owwwww|owpwwo|owwwww|owowwo|.o.oo."],
  cat: ["#ffd9c2", "oo....|obo...|obboo.|obbbbb|obbbbb|obyobb|obyobb|obbbbp|obbbob|.obbbo|..obbb|...ooo"],
};

type Scene = { sky: string[]; sun: string; land: string[] };
const SCENES: Partial<Record<Picture, Scene>> = {
  ridge: { sky: ["#4a2b5e", "#8a3f66", "#c95a5f", "#f0885a", "#fbb765"], sun: "#ffe3a0", land: ["#7a3a63", "#4b2654", "#23143a"] },
  canyon: { sky: ["#ffd9a8", "#ffc08a", "#ffa574"], sun: "#fff4d6", land: ["#e8784f", "#b8432f", "#6e1f22"] },
  dusk: { sky: ["#2a2a6b", "#5a3a94", "#a04a9c", "#e8709a"], sun: "#ffd0c2", land: ["#5b2f7d", "#2a1a4a"] },
  sea: { sky: ["#0f2350", "#1b3a72", "#2f5c98"], sun: "#fff3cf", land: ["#0c2f57"] },
  tide: { sky: ["#bfe8f2", "#dff4f2", "#fff6e0"], sun: "#ffffff", land: ["#3f9fc0"] },
};

const SIZE = 40;
type Paint = (x: number, y: number, w: number, h: number, colour: string) => void;

function character([ground, half]: [string, string], name: string, r: () => number, px: Paint) {
  px(0, 0, SIZE, SIZE, /#[0-3]$/.test(name) ? ground : `hsl(${Math.floor(r() * 360)} 65% 75%)`);
  half.split("|").forEach((row, y) => {
    [...row, ...[...row].reverse()].forEach((key, x) => {
      if (key !== ".") px(8 + x * 2, 8 + y * 2, 2, 2, COLOURS[key]);
    });
  });
}

function city(r: () => number, px: Paint) {
  px(0, 0, SIZE, SIZE, "#141a3c");
  for (let i = 0; i < 26; i++) px(r() * SIZE, r() * 18, 1, 1, "#8f9be0");
  px(8 + r() * 22, 5, 5, 5, "#ffe9b0");
  for (const [base, colour] of [[17, "#26306b"], [23, "#0b0f26"]] as const) {
    for (let x = 0; x < SIZE; ) {
      const w = 5 + Math.floor(r() * 4);
      const y = base + Math.floor(r() * 7);
      px(x, y, w, SIZE, colour);
      for (let yy = y + 2; yy < 38; yy += 3) {
        for (let xx = x + 1; xx < x + w - 1; xx += 2) if (r() < 0.33) px(xx, yy, 1, 1, "#ffce54");
      }
      x += w;
    }
  }
}

function landscape(kind: Picture, { sky, sun, land }: Scene, r: () => number, px: Paint) {
  const water = kind === "sea" || kind === "tide";
  const horizon = water ? 22 : 34;
  sky.forEach((colour, i) => px(0, Math.floor((i * horizon) / sky.length), SIZE, SIZE, colour));
  const x = 12 + Math.floor(r() * 14);
  const y = kind === "sea" ? 7 : 10;
  px(x - 3, y - 4, 7, 9, sun);
  px(x - 4, y - 3, 9, 7, sun);
  if (!water) {
    land.forEach((colour, i) => {
      let top = 19 + i * 6;
      for (let column = 0; column < SIZE; column++) {
        if (r() < 0.62) top += r() < 0.5 ? -1 : 1;
        top = Math.max(15 + i * 6, Math.min(24 + i * 6, top));
        px(column, top, 1, SIZE, colour);
      }
    });
    return;
  }
  px(0, horizon, SIZE, SIZE, land[0]);
  for (let row = horizon + 1; row < SIZE; row += 2) {
    const w = 2 + Math.floor(r() * 9);
    px(x - w / 2 + r() * 3 - 1, row, w, 1, sun);
  }
  if (kind === "tide") {
    px(0, 33, SIZE, 7, "#ecc58a");
    for (let column = 0; column < SIZE; column++) px(column, 32 + Math.sin(column / 4) * 1.6, 1, 2, "#ffffff");
  }
}

const pictures = new Map<string, HTMLCanvasElement>();

/** Draws a 40 by 40 picture such as "ridge#4" once and keeps it. There are at most 77 of them. */
export function pictureCanvas(name: string) {
  const known = pictures.get(name);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d")!;
  const px: Paint = (x, y, w, h, colour) => {
    g.fillStyle = colour;
    g.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  const kind = name.split("#")[0] as Picture;
  const r = random(hash(name));
  if (CHARACTERS[kind]) character(CHARACTERS[kind], name, r, px);
  else if (SCENES[kind]) landscape(kind, SCENES[kind], r, px);
  else city(r, px);
  pictures.set(name, canvas);
  return canvas;
}

const RESTING = ["..ww.ww....", "..wwwww....", "...www.....", "..kkokkoo..", ".kkokkooeo.", "okkokkoooo.", ".kkokkooo..", "..kkokko..."];
const FLAPPING = ["...........", "...........", "wwwwww.....", ...RESTING.slice(3)];
const STRIPES = [
  "#d81e4a", "#2563d9", "#0d8f7a", "#7a3bd1", "#e2560b", "#2f7d1f",
  "#c0268f", "#0b7fb0", "#a83232", "#5b5bd6", "#b0670a", "#3a6b6b",
];
export const BEE_WIDTH = 11;
export const BEE_HEIGHT = 8;
const MINE = "#ffffff";

export const stripeOf = (id: string, mine = false) => (mine ? MINE : STRIPES[hash(id) % STRIPES.length]);

const bees = new Map<string, HTMLCanvasElement>();

/** One bee, 11 by 8. Scale it up without smoothing. */
export function beeCanvas(stripe: string, flapping = false, facingLeft = false) {
  const key = `${stripe}${flapping}${facingLeft}`;
  const known = bees.get(key);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = BEE_WIDTH;
  canvas.height = BEE_HEIGHT;
  const g = canvas.getContext("2d")!;
  (flapping ? FLAPPING : RESTING).forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === ".") return;
      g.fillStyle = pixel === "w" || pixel === "e" ? "#ffffff" : pixel === "k" ? stripe : INK;
      g.fillRect(facingLeft ? BEE_WIDTH - 1 - x : x, y, 1, 1);
    });
  });
  bees.set(key, canvas);
  return canvas;
}
