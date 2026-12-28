import { assignCells } from "@/lib/hive/cells";
import { warmth } from "@/lib/hive/heat";
import { MAP_LIMIT, Moment } from "@/lib/hive/moment";
import { pictureOf } from "@/lib/hive/picture";
import { addHex, heatColour, Point, spiral, textOnHeat } from "./hex";
import { pictureCanvas } from "./sprites";
import type { TextFitter } from "./text";

/** What a place on the map shows right now. It shrinks away before it shows another post. */
type Cell = { post: string | null; title: string; picture: string | null; size: number; heat: number; goal: number };

export class Comb {
  places: Point[] = [];
  /** the post in each place, from assignCells */
  posts: (string | null)[] = [];
  private index = new Map<string, number>();
  private cells: Cell[] = [];

  arrange(tall: boolean) {
    this.places = spiral(tall);
  }

  update(moment: Moment, keep: string[]) {
    const ranked = moment.upcoming.length ? [...moment.hottest, ...moment.upcoming] : moment.hottest;
    this.posts = assignCells(this.posts, ranked, { limit: MAP_LIMIT, keep });
    this.index.clear();
    this.posts.forEach((id, i) => {
      const post = id ? moment.posts.get(id) : undefined;
      const cell = (this.cells[i] ??= { post: null, title: "", picture: null, size: 0, heat: 0, goal: 0 });
      cell.goal = post ? warmth(post.hotKey, moment.at, moment.scale) : 0;
      if (post) this.index.set(post.id, i);
      if (post && cell.post === null) this.show(cell, moment, post.id);
    });
  }

  private show(cell: Cell, moment: Moment, id: string) {
    const { title } = moment.posts.get(id)!;
    Object.assign(cell, { post: id, title, picture: pictureOf(title, id), size: 0, heat: cell.goal });
  }

  place = (post: string): Point | null => {
    const i = this.index.get(post);
    return i === undefined ? null : this.places[i];
  };

  /** Every cell that holds a post, including posts that have not been written yet in a replay. */
  taken() {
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
      if (cell.picture) {
        g.save();
        g.beginPath();
        addHex(g, x, y, r * (0.95 - 0.13 * cell.heat));
        g.clip();
        g.drawImage(pictureCanvas(cell.picture), x - r, y - r, r * 2, r * 2);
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
