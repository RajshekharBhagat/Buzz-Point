import type { Point } from "./hex";

export type Room = { x: number; y: number; w: number; h: number };
type Lens = { x: number; y: number; zoom: number; cx: number; cy: number };

const SMALLEST = 24;
const MAX_ZOOM = 420;
const CLOSEST_FIT = 130;
const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** `now` is what is on screen and glides towards `aim`. Zoom is the radius of a cell in pixels. */
export class Camera {
  now: Lens = { x: 0, y: 0, zoom: 70, cx: 0, cy: 0 };
  private aim: Lens = { ...this.now };
  room: Room = { x: 0, y: 0, w: 1, h: 1 };
  /** how far out you can go: a little further than everything in view */
  least = SMALLEST;
  private reach = { x: 10, y: 9 };

  /** where the camera is going */
  get target(): Readonly<Lens> {
    return this.aim;
  }

  setRoom(room: Room) {
    this.room = room;
    this.aim.cx = room.x + room.w / 2;
    this.aim.cy = room.y + room.h / 2;
  }

  toScreen(p: Point): Point {
    const { x, y, zoom, cx, cy } = this.now;
    return { x: (p.x - x) * zoom + cx, y: (p.y - y) * zoom + cy };
  }

  toMap(p: Point): Point {
    const { x, y, zoom, cx, cy } = this.now;
    return { x: (p.x - cx) / zoom + x, y: (p.y - cy) / zoom + y };
  }

  /** Shows as many cells as stay readable, or with `whole` every one of them. `smallest` is the smallest a cell may get. */
  fit(cells: Point[], whole = false, smallest = SMALLEST) {
    if (!cells.length) cells = [{ x: 0, y: 0 }];
    const xs = cells.map((p) => p.x);
    const ys = cells.map((p) => p.y);
    const left = Math.min(...xs) - 1;
    const right = Math.max(...xs) + 1;
    const top = Math.min(...ys) - 1.15;
    const bottom = Math.max(...ys) + 1.05;
    const zoom = Math.min(this.room.w / (right - left), this.room.h / (bottom - top));
    this.aim.x = (left + right) / 2;
    this.aim.y = (top + bottom) / 2;
    this.aim.zoom = clamp(zoom, whole ? smallest : this.room.w <= 700 ? 60 : 46, CLOSEST_FIT);
    // one cell, or none, would otherwise take many turns of the wheel to leave
    this.least = clamp(Math.min(zoom, CLOSEST_FIT) * 0.8, smallest, CLOSEST_FIT);
    this.reach = { x: Math.max(10, -left, right), y: Math.max(9, -top, bottom) };
  }

  goTo(p: Point) {
    this.aim.x = p.x;
    this.aim.y = p.y;
    this.aim.zoom = clamp(Math.min(this.room.w, this.room.h) * 0.32, 64, 190);
  }

  /** Starts from here and glides to where it was going. */
  arriveFrom(p: Point | null, zoom: number) {
    this.now = { ...this.aim, zoom, ...(p && { x: p.x, y: p.y }) };
  }

  /** Moves only as far as needed to have the whole cell in view. */
  reveal(p: Point) {
    const { zoom } = this.aim;
    const x = Math.max(0, this.room.w / 2 / zoom - 1.2);
    const y = Math.max(0, this.room.h / 2 / zoom - 1.3);
    this.aim.x = clamp(this.aim.x, p.x - x, p.x + x);
    this.aim.y = clamp(this.aim.y, p.y - y, p.y + y);
  }

  zoomBy(factor: number, at: Point = { x: this.aim.cx, y: this.aim.cy }) {
    const { aim } = this;
    const zoom = clamp(aim.zoom * factor, this.least, MAX_ZOOM);
    const x = (at.x - aim.cx) / aim.zoom + aim.x;
    const y = (at.y - aim.cy) / aim.zoom + aim.y;
    aim.zoom = zoom;
    aim.x = x - (at.x - aim.cx) / zoom;
    aim.y = y - (at.y - aim.cy) / zoom;
    this.keepNear();
  }

  /** Follows the finger, so it does not glide. */
  drag(dx: number, dy: number) {
    this.aim.x -= dx / this.aim.zoom;
    this.aim.y -= dy / this.aim.zoom;
    this.keepNear();
    this.now.x = this.aim.x;
    this.now.y = this.aim.y;
  }

  private keepNear() {
    this.aim.x = clamp(this.aim.x, -this.reach.x, this.reach.x);
    this.aim.y = clamp(this.aim.y, -this.reach.y, this.reach.y);
  }

  jump() {
    this.now = { ...this.aim };
  }

  /** Returns true while still gliding. */
  step(ease: number) {
    let moving = false;
    for (const key of ["x", "y", "zoom", "cx", "cy"] as const) {
      const left = this.aim[key] - this.now[key];
      const pixels = key === "x" || key === "y" ? Math.abs(left) * this.now.zoom : Math.abs(left);
      if (pixels < 0.1) this.now[key] = this.aim[key];
      else {
        this.now[key] += left * ease;
        moving = true;
      }
    }
    return moving;
  }
}
