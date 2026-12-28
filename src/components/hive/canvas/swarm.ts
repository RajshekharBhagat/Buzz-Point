import { hash } from "../../../lib/hive/random";
import type { Point } from "./hex";

export type Bee = Point & {
  id: string;
  post: string;
  target: Point;
  facing: number;
  /** makes each bee bob at its own moment */
  phase: number;
  leaving: boolean;
};

type Seating = {
  seats: Map<string, string>;
  /** the centre of a post's cell, or null when it is not on the map */
  place: (post: string) => Point | null;
  me: string;
  selected: string | null;
};

const FEW = 60;
const A_FEW = 3;

/** Where bee number `k` of `n` sits: along the top edge of the cell. */
function seatAt(cell: Point, k: number, n: number): Point {
  const a = -Math.PI / 2 + (k - (n - 1) / 2) * Math.min(0.62, 5.4 / n);
  return { x: cell.x + Math.cos(a) * 0.8, y: cell.y + Math.sin(a) * 0.8 };
}

/** The bees that are drawn: a few per cell. Everyone else is only counted. */
export class Swarm {
  bees = new Map<string, Bee>();
  /** people per post, drawn or not */
  crowd = new Map<string, number>();
  /** drawn bees per post */
  drawn = new Map<string, number>();
  private before = new Map<string, string>();

  seat({ seats, place, me, selected }: Seating) {
    this.crowd.clear();
    this.drawn.clear();
    let onMap = 0;
    for (const post of seats.values()) {
      this.crowd.set(post, (this.crowd.get(post) ?? 0) + 1);
      if (place(post)) onMap++;
    }
    const few = onMap <= FEW;
    const chosen = new Map<string, string[]>();
    const choose = (id: string) => {
      const post = seats.get(id);
      if (!post || !place(post)) return;
      const group = chosen.get(post) ?? [];
      if (!group.length) chosen.set(post, group);
      if (group.length < (few ? 9 : post === selected ? 7 : A_FEW)) group.push(id);
    };
    // you first, then bees already in the air, so nobody is swapped for a stranger
    choose(me);
    for (const id of this.bees.keys()) if (id !== me) choose(id);
    for (const id of seats.keys()) if (id !== me && !this.bees.has(id)) choose(id);

    const staying = new Set<string>();
    for (const [post, group] of chosen) {
      const cell = place(post)!;
      this.drawn.set(post, group.length);
      group.forEach((id, k) => {
        staying.add(id);
        const target = seatAt(cell, k, group.length);
        const bee = this.bees.get(id);
        if (bee) Object.assign(bee, { post, target, leaving: false });
        else this.bees.set(id, this.arrive(id, post, target, place, few));
      });
    }
    for (const [id, bee] of this.bees) {
      if (staying.has(id)) continue;
      if (few && !seats.has(id)) {
        bee.leaving = true;
        bee.target = { x: hash(id) % 2 ? -11 : 11, y: -9 };
      } else this.bees.delete(id);
    }
    this.before = new Map(seats);
  }

  private arrive(id: string, post: string, target: Point, place: Seating["place"], few: boolean): Bee {
    const h = hash(id);
    const side = h % 2 ? -1 : 1;
    const last = this.before.get(id);
    const from =
      (last && last !== post && place(last)) ||
      (few ? { x: side * 10, y: -8 } : { x: target.x + side * 0.9, y: target.y - 0.9 });
    return { id, post, target, x: from.x, y: from.y, facing: 1, phase: (h % 628) / 100, leaving: false };
  }

  /** Returns true while any bee is still flying. */
  step(ease: number) {
    let flying = false;
    for (const [id, bee] of this.bees) {
      const dx = bee.target.x - bee.x;
      const dy = bee.target.y - bee.y;
      if (Math.abs(dx) > 0.08) bee.facing = dx;
      if (Math.hypot(dx, dy) < 0.01) {
        bee.x = bee.target.x;
        bee.y = bee.target.y;
        if (bee.leaving) this.bees.delete(id);
        continue;
      }
      bee.x += dx * ease;
      bee.y += dy * ease;
      flying = true;
    }
    return flying;
  }
}
