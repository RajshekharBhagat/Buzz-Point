import { assignCells } from "@/lib/hive/cells";
import { warmth } from "@/lib/hive/heat";
import { MAP_LIMIT, Moment } from "@/lib/hive/moment";
import { pictureOf } from "@/lib/hive/picture";
import { addHex, FLOWER, heatColour, patchCentres, Point, spiral, textOnHeat } from "./hex";
import { drawPhoto, photo } from "./photos";
import { pictureCanvas } from "./sprites";
import type { TextFitter } from "./text";

/** On the map of the hives, every hive is a patch of cells with its hottest posts. */
export type Patch = { hive: string; posts: string[] };

const MOST_PATCHES = 40;
const FREE = "#ffd75e";

/** What a place on the map shows right now. It shrinks away before it shows another post. */
type Cell = { post: string | null; title: string; picture: string | null; image: string | null; size: number; heat: number; goal: number };

export class Comb {
  /** `onPhoto` is called when a picture has arrived and the map should be drawn again */
  constructor(private onPhoto: () => void = () => {}) {}

  places: Point[] = [];
  /** the post in each place, from assignCells */
  posts: (string | null)[] = [];
  private index = new Map<string, number>();
  private cells: Cell[] = [];
  private tall = false;
  /** the hives in their order of arrival: a hive keeps its place while the map is open */
  private hives: string[] = [];
  private centres: Point[] | null = null;

  arrange(tall: boolean) {
    this.tall = tall;
    if (this.centres) this.placePatches();
    else this.places = spiral(tall);
  }

  private placePatches() {
    this.centres = patchCentres(this.tall, MOST_PATCHES);
    this.places = this.centres.flatMap((c) => FLOWER.map((cell) => ({ x: c.x + cell.x, y: c.y + cell.y })));
  }

  /** The hives on the map and the middle of each, or nothing on the map of one hive. */
  patches() {
    return this.centres ? this.hives.map((hive, i) => ({ hive, at: this.centres![i] })) : [];
  }

  /** The patch this point is in, or with `always` the nearest one. */
  patchAt(p: Point, always = false): { hive: string; at: Point } | null {
    let best = null;
    let low = always ? Infinity : 2.9;
    for (const patch of this.patches()) {
      const distance = Math.hypot(p.x - patch.at.x, p.y - patch.at.y);
      if (distance < low) [low, best] = [distance, patch];
    }
    return best;
  }

  private choose(ranked: string[], keep: string[], patches?: Patch[]) {
    if (!patches) return assignCells(this.posts, ranked, { limit: MAP_LIMIT, keep });
    if (!this.centres) this.placePatches();
    const posts = new Map(patches.map((patch) => [patch.hive, patch.posts]));
    // a hive that left makes room, the others stay where they are
    const coming = patches.map((patch) => patch.hive).filter((hive) => !this.hives.includes(hive));
    this.hives = this.hives.flatMap((hive) => (posts.has(hive) ? hive : (coming.shift() ?? []))).concat(coming).slice(0, MOST_PATCHES);
    const size = FLOWER.length;
    return this.hives.flatMap((hive, i) => {
      const own = posts.get(hive)!;
      const before = this.posts.slice(i * size, (i + 1) * size).map((id) => (id && own.includes(id) ? id : null));
      const cells = assignCells(before, own, { limit: size, margin: 2, keep: keep.filter((id) => own.includes(id)) });
      return Array.from({ length: size }, (_, k) => cells[k] ?? null);
    });
  }

  update(moment: Moment, keep: string[], patches?: Patch[]) {
    const ranked = moment.upcoming.length ? [...moment.hottest, ...moment.upcoming] : moment.hottest;
    this.posts = this.choose(ranked, keep, patches);
    this.index.clear();
    this.posts.forEach((id, i) => {
      const post = id ? moment.posts.get(id) : undefined;
      const cell = (this.cells[i] ??= { post: null, title: "", picture: null, image: null, size: 0, heat: 0, goal: 0 });
      cell.goal = post ? warmth(post.hotKey, moment.at, moment.scale) : 0;
      if (post) this.index.set(post.id, i);
      if (post && cell.post === null) this.show(cell, moment, post.id);
    });
  }

  private show(cell: Cell, moment: Moment, id: string) {
    const { title, image } = moment.posts.get(id)!;
    Object.assign(cell, { post: id, title, picture: pictureOf(title, id), image, size: 0, heat: cell.goal });
  }

  place = (post: string): Point | null => {
    const i = this.index.get(post);
    return i === undefined ? null : this.places[i];
  };

  /** Every cell that holds a post, including posts that have not been written yet in a replay. A patch counts as a whole. */
  taken() {
    if (this.centres) return this.places.slice(0, this.hives.length * FLOWER.length);
    return this.places.filter((_, i) => this.posts[i]);
  }

  shown() {
    return [...this.index].map(([id, i]) => ({ id, at: this.places[i] }));
  }

  size(post: string) {
    const i = this.index.get(post);
    return i === undefined ? 0 : this.cells[i].size;
  }

  hit(p: Point): string | null {
    for (const [id, i] of this.index) {
      if (Math.hypot(p.x - this.places[i].x, p.y - this.places[i].y) < 0.82) return id;
    }
    return null;
  }

  /** Grows, shrinks and warms the cells. Returns true while any of them is changing. */
  step(ease: number, moment: Moment) {
    let moving = false;
    this.cells.forEach((cell, i) => {
      const id = this.posts[i] ?? null;
      const wanted = id !== null && moment.posts.has(id) ? id : null;
      if (cell.post !== wanted && cell.size < 0.08) {
        cell.post = null;
        cell.size = 0;
        if (wanted) this.show(cell, moment, wanted);
      }
      if (cell.post === null) return;
      const on = cell.post === wanted;
      const goal = on ? 0.74 + 0.2 * cell.goal : 0;
      const left = goal - cell.size;
      const warmer = on ? cell.goal - cell.heat : 0;
      if (Math.abs(left) < 0.001 && Math.abs(warmer) < 0.002) {
        cell.size = goal;
        if (on) cell.heat = cell.goal;
        if (on) return;
      }
      cell.size += left * (on ? ease : Math.min(1, ease * 1.8));
      cell.heat += warmer * ease;
      moving = true;
    });
    return moving;
  }

  /** The free cells of each patch, so that a hive with one post still looks like a place. */
  drawPatches(g: CanvasRenderingContext2D, zoom: number, toScreen: (p: Point) => Point) {
    if (!this.centres) return;
    g.beginPath();
    for (const place of this.taken()) {
      const { x, y } = toScreen(place);
      addHex(g, x, y, zoom * 0.93);
    }
    g.fillStyle = FREE;
    g.fill();
  }

  draw(g: CanvasRenderingContext2D, zoom: number, toScreen: (p: Point) => Point, width: number, height: number, text: TextFitter) {
    this.cells.forEach((cell, i) => {
      if (cell.post === null || cell.size < 0.02) return;
      const { x, y } = toScreen(this.places[i]);
      const r = zoom * cell.size;
      if (x < -r || x > width + r || y < -r || y > height + r) return;
      g.beginPath();
      addHex(g, x, y, r);
      g.fillStyle = heatColour(cell.heat);
      g.fill();
      // the title stands in until the picture has arrived, and stays if it never does
      const image = cell.image && photo(cell.image, this.onPhoto);
      if (image || (cell.picture && !cell.image)) {
        g.save();
        g.beginPath();
        addHex(g, x, y, r * (0.95 - 0.13 * cell.heat));
        g.clip();
        if (image) drawPhoto(g, image, x - r, y - r, r * 2);
        else g.drawImage(pictureCanvas(cell.picture!), x - r, y - r, r * 2, r * 2);
        g.restore();
        return;
      }
      const { size, lines } = text.fit(g, cell.title);
      // half sizes, so that growing cells do not need new letters for every frame
      const px = Math.round(size * r * 2) / 2;
      if (px <= 6) return;
      g.font = text.font(px);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = textOnHeat(cell.heat);
      const top = y - ((lines.length - 1) * px * 1.15) / 2;
      lines.forEach((line, j) => g.fillText(line, x, top + j * px * 1.15));
    });
  }
}
