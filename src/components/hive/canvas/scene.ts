import type { Moment } from "@/lib/hive/moment";
import { num } from "@/lib/hive/words";
import { Camera, Room } from "./camera";
import { Comb, Patch } from "./comb";
import { addHex, Direction, HOT, INK, neighbour, Point, SQRT3, WAX, WAX_LINE } from "./hex";
import { BEE_HEIGHT, BEE_WIDTH, beeCanvas, stripeOf } from "./sprites";
import { Swarm } from "./swarm";
import { TextFitter } from "./text";

export type SceneData = {
  moment: Moment;
  /** the id of your own bee */
  me: string;
  names: Map<string, string>;
  /** the first three posts of the ranked list */
  podium: string[];
  selected: string | null;
  highlighted: string | null;
  /** given on the map of the hives */
  patches?: Patch[];
  /** the map you zoomed in or out from, so the camera can go on from there: a hive, or "" for the map of the hives */
  from?: string | null;
};

/** What zooming far enough leads to. */
export type Doors = {
  /** into a patch */
  onEnter(hive: string): void;
  /** out of the hive */
  onLeave(): void;
  /** you may go there soon, so it can be loaded already: a hive, or "" for the map of the hives */
  onNear(map: string): void;
};

const DOOR_MS = 4000;
const PULSE_MS = 900;
const MOST_PULSES = 12;
// resting bees only bob by a pixel or two, which needs few frames
const RESTING_FRAME_MS = 90;
// the wheel keeps turning for a moment after you have gone through a door. Turning back works at once
const SETTLE_MS = 500;
// what was loaded ahead gets old
const NEAR_AGAIN_MS = 60_000;
// how much further than the edge you have to zoom out to leave
const PULL_TO_LEAVE = 1.4;
// the cells of the hives may become this small, so that all hives are in view
const SMALLEST_IN_PATCH = 11;

/** Draws the hive. It only runs while something moves, and not at all while it cannot be seen. */
export class HiveScene {
  readonly camera = new Camera();
  readonly comb = new Comb(() => this.wake());
  readonly swarm = new Swarm();
  private g: CanvasRenderingContext2D;
  private text: TextFitter;
  private data: SceneData | null = null;
  private pulses = new Map<string, number>();
  private width = 0;
  private height = 0;
  private density = 1;
  private frame = 0;
  private timer = 0;
  private last = 0;
  private visible = true;
  private still = false;
  private touched = false;
  private fitted = 0;
  private readonly born = performance.now();
  private pull = 1;
  /** when a door was opened. If the next page never comes, the map works again after a while */
  private goneAt = -Infinity;
  private fitZoom = 0;
  private near = { map: null as string | null, at: 0 };

  constructor(
    private canvas: HTMLCanvasElement,
    private doors?: Doors
  ) {
    this.g = canvas.getContext("2d", { alpha: false })!;
    this.text = new TextFitter(getComputedStyle(canvas).fontFamily);
  }

  setStill(still: boolean) {
    this.still = still;
    this.wake();
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (visible) this.wake();
    else this.sleep();
  }

  fontsReady() {
    this.text.forget();
    this.wake();
  }

  update(data: SceneData) {
    const before = this.data;
    this.data = data;
    this.arrange();
    if (!before) {
      this.fit();
      this.arrive();
    } else if (data.selected !== before.selected) {
      if (data.selected) this.goTo(data.selected);
      else this.fit();
    } else if (!this.touched && !data.selected && this.comb.taken().length !== this.fitted) this.fit();
    this.wake();
  }

  private arrive() {
    const { from, patches, selected } = this.data ?? {};
    this.camera.jump();
    if (from === null || from === undefined || selected || !this.width) return;
    const patch = patches && this.comb.patches().find((p) => p.hive === from);
    if (patch) this.camera.arriveFrom(patch.at, this.doorZoom());
    else if (!patches) this.camera.arriveFrom(null, this.camera.target.zoom * 0.35);
  }

  /** A patch opens once it more than fills the room. */
  private doorZoom() {
    const { w, h } = this.camera.room;
    return Math.max(Math.min(w, h) / 4.4, this.fitZoom * 1.5);
  }

  private arrange() {
    if (!this.data || !this.width) return;
    const { moment, podium, selected, me, patches } = this.data;
    const keep = [selected, ...podium].filter((id): id is string => id !== null && moment.posts.has(id));
    this.comb.update(moment, [...new Set(keep)], patches);
    this.swarm.seat({ seats: moment.seats, place: this.comb.place, me, selected });
  }

  /** `room` is the part of the canvas that nothing covers. */
  resize(width: number, height: number, room: Room) {
    this.density = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(width * this.density);
    this.canvas.height = Math.round(height * this.density);
    const first = !this.width;
    this.width = width;
    this.height = height;
    // by the whole canvas, not the room, so opening a panel never moves the cells
    this.comb.arrange(width < height * 0.95);
    this.camera.setRoom(room);
    this.arrange();
    if (this.data?.selected) this.goTo(this.data.selected);
    else this.fit();
    if (first) this.arrive();
    // changing the size clears the canvas, so draw before the browser shows it
    if (this.visible) this.paint(performance.now(), 0);
    this.wake();
  }

  fit() {
    this.touched = false;
    const cells = this.comb.taken();
    this.fitted = cells.length;
    const isWorld = !!this.data?.patches;
    // room for the names above the patches, and beside them for the buttons
    const around = this.comb.patches().flatMap(({ at }) => [
      { x: at.x - SQRT3 - 0.9, y: at.y - 2.35 },
      { x: at.x + SQRT3 + 0.9, y: at.y },
    ]);
    this.camera.fit([...cells, ...around], isWorld, isWorld ? SMALLEST_IN_PATCH : undefined);
    this.fitZoom = this.camera.target.zoom;
    this.pull = 1;
    this.goneAt = -Infinity;
    this.wake();
  }

  goTo(post: string) {
    const place = this.comb.place(post);
    if (place) this.camera.goTo(place);
    this.wake();
  }

  reveal(post: string) {
    const place = this.comb.place(post);
    if (place) this.camera.reveal(place);
    this.wake();
  }

  zoom(factor: number, at?: Point) {
    const now = performance.now();
    const { from, patches } = this.data ?? {};
    const isSameWay = patches ? factor < 1 : factor > 1;
    const cameByDoor = from !== null && from !== undefined;
    if ((cameByDoor && isSameWay && now - this.born < SETTLE_MS) || now - this.goneAt < DOOR_MS) return;
    this.touched = true;
    const stuck = factor < 1 && this.camera.target.zoom <= this.camera.least + 0.01;
    this.camera.zoomBy(factor, at);
    if (this.data?.patches) this.tryEntering(factor, at);
    else this.tryLeaving(factor, stuck);
    this.wake();
  }

  private tryEntering(factor: number, at?: Point) {
    if (factor <= 1) return;
    const { x, y, zoom, cx, cy } = this.camera.target;
    const aim = at ? { x: (at.x - cx) / zoom + x, y: (at.y - cy) / zoom + y } : { x, y };
    const patch = this.comb.patchAt(aim, true);
    if (!patch) return;
    this.comeNear(patch.hive);
    if (this.camera.target.zoom < this.doorZoom()) return;
    this.goneAt = performance.now();
    this.camera.goTo(patch.at);
    this.doors?.onEnter(patch.hive);
  }

  private tryLeaving(factor: number, stuck: boolean) {
    if (factor < 1) this.comeNear("");
    this.pull = stuck ? this.pull / factor : 1;
    if (this.pull < PULL_TO_LEAVE) return;
    this.goneAt = performance.now();
    this.pull = 1;
    this.doors?.onLeave();
  }

  drag(dx: number, dy: number) {
    this.touched = true;
    this.camera.drag(dx, dy);
    this.wake();
  }

  hit(at: Point) {
    return this.comb.hit(this.camera.toMap(at));
  }

  /** The hive whose patch is here, on the map of the hives. */
  hitPatch(at: Point) {
    return this.comb.patchAt(this.camera.toMap(at))?.hive ?? null;
  }

  /** Says once in a while which map you may go to. */
  comeNear(map: string) {
    const now = performance.now();
    if (this.near.map === map && now - this.near.at < NEAR_AGAIN_MS) return;
    this.near = { map, at: now };
    this.doors?.onNear(map);
  }

  next(from: string, direction: Direction) {
    const place = this.comb.place(from);
    return place && neighbour(this.comb.shown(), place, direction);
  }

  pulse(posts: Iterable<string>) {
    if (this.still) return;
    for (const post of posts) {
      if (this.pulses.size >= MOST_PULSES) break;
      if (!this.pulses.has(post) && this.comb.place(post)) this.pulses.set(post, performance.now());
    }
    this.wake();
  }

  destroy() {
    this.visible = false;
    this.sleep();
  }

  private sleep() {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.timer);
    this.frame = this.timer = 0;
  }

  private wake() {
    if (!this.visible || this.frame || !this.width) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = 0;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.run);
  }

  private run = (now: number) => {
    this.frame = 0;
    const dt = Math.max(0, Math.min(100, now - this.last));
    this.last = now;
    const moving = this.paint(now, dt);
    if (moving) this.frame = requestAnimationFrame(this.run);
    else if (!this.still && this.swarm.bees.size) this.timer = window.setTimeout(() => this.wake(), RESTING_FRAME_MS);
  };

  /** Moves everything on by `dt` and draws it. Returns true while something is still moving. */
  private paint(now: number, dt: number) {
    if (!this.data) return false;
    const ease = (ms: number) => (this.still ? 1 : 1 - Math.exp(-dt / ms));
    const gliding = this.camera.step(ease(170));
    const changing = this.comb.step(ease(170), this.data.moment);
    const flying = this.swarm.step(ease(420));
    this.draw(now);
    return gliding || changing || flying || this.pulses.size > 0;
  }

  private draw(now: number) {
    const { g, density, width, height, camera } = this;
    const toScreen = (p: Point) => camera.toScreen(p);
    const { zoom } = camera.now;
    g.setTransform(density, 0, 0, density, 0, 0);
    g.imageSmoothingEnabled = false;
    this.drawWax(zoom);
    this.comb.drawPatches(g, zoom, toScreen);
    this.comb.draw(g, zoom, toScreen, width, height, this.text);
    const { selected, highlighted } = this.data!;
    if (selected) this.outline(selected, 4, 4);
    this.drawPulses(now, zoom);
    this.drawBees(now, zoom);
    this.drawPodium(zoom);
    this.drawNames(zoom);
    if (highlighted && highlighted !== selected) this.drawHighlight(highlighted, zoom);
  }

  private drawWax(zoom: number) {
    const { g, width, height, camera } = this;
    g.fillStyle = WAX;
    g.fillRect(0, 0, width, height);
    const from = camera.toMap({ x: 0, y: 0 });
    const to = camera.toMap({ x: width, y: height });
    g.beginPath();
    for (let r = Math.floor(from.y / 1.5) - 1; r <= Math.ceil(to.y / 1.5) + 1; r++) {
      const last = Math.ceil(to.x / SQRT3 - r / 2) + 1;
      for (let q = Math.floor(from.x / SQRT3 - r / 2) - 1; q <= last; q++) {
        const { x, y } = camera.toScreen({ x: SQRT3 * (q + r / 2), y: 1.5 * r });
        addHex(g, x, y, zoom * 0.93);
      }
    }
    g.strokeStyle = WAX_LINE;
    g.lineWidth = Math.max(1.5, zoom * 0.025);
    g.stroke();
  }

  private outline(post: string, gap: number, thickness: number) {
    const place = this.comb.place(post);
    if (!place) return;
    const { x, y } = this.camera.toScreen(place);
    this.g.beginPath();
    addHex(this.g, x, y, this.camera.now.zoom * this.comb.size(post) + gap);
    this.g.strokeStyle = INK;
    this.g.lineWidth = thickness;
    this.g.stroke();
  }

  private drawPulses(now: number, zoom: number) {
    for (const [post, start] of this.pulses) {
      const k = Math.max(0, (now - start) / PULSE_MS);
      const place = this.comb.place(post);
      if (k > 1 || !place || this.still) {
        this.pulses.delete(post);
        continue;
      }
      const { x, y } = this.camera.toScreen(place);
      this.g.beginPath();
      addHex(this.g, x, y, zoom * (0.9 + k * 0.5));
      this.g.strokeStyle = `rgb(216 30 74 / ${1 - k})`;
      this.g.lineWidth = 5 * (1 - k) + 1;
      this.g.stroke();
    }
  }

  private drawBees(now: number, zoom: number) {
    const { g, density, width, height, still, swarm, text } = this;
    const { me, names, selected } = this.data!;
    const scale = Math.max(2, Math.min(5, Math.round(zoom / (swarm.bees.size > 60 ? 30 : 26))));
    // whole device pixels, or the pixel art gets uneven rows
    const pixel = Math.max(1, Math.round(scale * density)) / density;
    const w = BEE_WIDTH * pixel;
    const h = BEE_HEIGHT * pixel;
    const snap = (v: number) => Math.round(v * density) / density;
    const flags: [string, Point][] = [];
    for (const bee of swarm.bees.values()) {
      const far = Math.hypot(bee.target.x - bee.x, bee.target.y - bee.y);
      const { x, y } = this.camera.toScreen(bee);
      if (x < -60 || x > width + 60 || y < -60 || y > height + 60) continue;
      const lift = still ? 0 : Math.min(far, 1) * Math.sin(now / 90 + bee.phase) * 0.12 * zoom;
      const bob = still ? 0 : Math.sin(now / 420 + bee.phase) * 1.5;
      const flapping = far > 0.06 && !still && Math.floor(now / 60) % 2 === 1;
      const image = beeCanvas(stripeOf(bee.id, bee.id === me), flapping, bee.facing < 0);
      g.drawImage(image, snap(x - w / 2), snap(y + lift - bob - h / 2), w, h);
      if (bee.id === me || (selected && bee.post === selected)) flags.push([bee.id, { x, y: y + lift - bob - h / 2 }]);
    }
    if (zoom > 30) {
      for (const { id, at } of this.comb.shown()) {
        const more = (swarm.crowd.get(id) ?? 0) - (swarm.drawn.get(id) ?? 0);
        if (more <= 0 || this.comb.size(id) < 0.3) continue;
        const { x, y } = this.camera.toScreen(at);
        text.flag(g, x, y + zoom * this.comb.size(id) * 0.72, `+${num(more)}`, INK, -Infinity, Infinity);
      }
    }
    const { x: left, w: roomWidth } = this.camera.room;
    // your own flag goes last, on top of the others
    for (const [id, { x, y }] of flags.sort(([a], [b]) => Number(a === me) - Number(b === me))) {
      const name = id === me ? "You" : names.get(id);
      if (name) text.flag(g, x, y - 22, name, id === me ? HOT : INK, left, left + roomWidth);
    }
  }

  private drawPodium(zoom: number) {
    if (zoom < 30) return;
    const { g } = this;
    this.data!.podium.forEach((post, i) => {
      const place = this.comb.place(post);
      if (!place) return;
      const r = Math.max(11, zoom * 0.2);
      const centre = this.camera.toScreen(place);
      // in small cells it moves out, off the first letters of the title
      const x = centre.x - Math.max(zoom * 0.8, zoom * 0.64 + r);
      g.beginPath();
      addHex(g, x, centre.y, r);
      g.fillStyle = INK;
      g.fill();
      g.fillStyle = "#ffffff";
      g.font = this.text.font(r * 1.05);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(i + 1), x, centre.y + 1);
    });
  }

  /** The name of every hive, in the free row above its patch. */
  private drawNames(zoom: number) {
    const size = Math.max(13, Math.min(26, zoom * 0.48));
    for (const { hive, at } of this.comb.patches()) {
      const { x, y } = this.camera.toScreen({ x: at.x, y: at.y - 2.98 });
      this.text.flag(this.g, x, y - size * 0.72, `h/${hive}`, INK, -Infinity, Infinity, size);
    }
  }

  private drawHighlight(post: string, zoom: number) {
    const place = this.comb.place(post);
    const about = this.data!.moment.posts.get(post);
    if (!place || !about) return;
    this.outline(post, 5, 5);
    const { x, y } = this.camera.toScreen(place);
    const { room } = this.camera;
    const here = this.swarm.crowd.get(post) ?? 0;
    const top = Math.max(room.y + 4, y - zoom * 0.9 - 20);
    this.text.flag(this.g, x, top, here ? `${about.title}, ${num(here)} here` : about.title, INK, room.x, room.x + room.w);
  }
}
