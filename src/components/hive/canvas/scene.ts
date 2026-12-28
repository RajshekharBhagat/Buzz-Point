import type { Moment } from "@/lib/hive/moment";
import { num } from "@/lib/hive/words";
import { Camera, Room } from "./camera";
import { Comb } from "./comb";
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
  /** true while a replay plays: bees then fly faster */
  fast: boolean;
  /** true to show the whole hive, even where the cells become too small to read */
  whole: boolean;
};

const PULSE_MS = 900;
const MOST_PULSES = 12;
// resting bees only bob by a pixel or two, which needs few frames
const RESTING_FRAME_MS = 90;

/** Draws the hive. It only runs while something moves, and not at all while it cannot be seen. */
export class HiveScene {
  readonly camera = new Camera();
  readonly comb = new Comb();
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

  constructor(private canvas: HTMLCanvasElement) {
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
      this.camera.jump();
    } else if (data.whole !== before.whole && !data.selected) this.fit();
    else if (data.selected !== before.selected) {
      if (data.selected) this.goTo(data.selected);
      else this.fit();
    } else if (!this.touched && !data.selected && this.comb.taken().length !== this.fitted) this.fit();
    this.wake();
  }

  private arrange() {
    if (!this.data || !this.width) return;
    const { moment, podium, selected, me } = this.data;
    const keep = [selected, ...podium].filter((id): id is string => id !== null && moment.posts.has(id));
    this.comb.update(moment, [...new Set(keep)]);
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
    if (first) this.camera.jump();
    // changing the size clears the canvas, so draw before the browser shows it
    if (this.visible) this.paint(performance.now(), 0);
    this.wake();
  }

  fit() {
    this.touched = false;
    const cells = this.comb.taken();
    this.fitted = cells.length;
    this.camera.fit(cells, this.data?.whole);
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
    this.touched = true;
    this.camera.zoomBy(factor, at);
    this.wake();
  }

  drag(dx: number, dy: number) {
    this.touched = true;
    this.camera.drag(dx, dy);
    this.wake();
  }

  hit(at: Point) {
    return this.comb.hit(this.camera.toMap(at));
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
    const flying = this.swarm.step(ease(this.data.fast ? 160 : 420));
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
    this.comb.draw(g, zoom, toScreen, width, height, this.text);
    const { selected, highlighted } = this.data!;
    if (selected) this.outline(selected, 4, 4);
    this.drawPulses(now, zoom);
    this.drawBees(now, zoom);
    this.drawPodium(zoom);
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
      const x = centre.x - zoom * 0.8;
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
