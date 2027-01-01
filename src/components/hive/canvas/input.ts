import type { Point } from "./hex";
import type { HiveScene } from "./scene";

type Handlers = { onHover(post: string | null): void; onPick(post: string | null): void; onPickHive(hive: string): void };

const TAP_MOVES = 6;

/** Mouse, touch and wheel for the map. Returns a function that takes everything off again. */
export function attachInput(area: HTMLElement, canvas: HTMLCanvasElement, scene: HiveScene, on: Handlers) {
  const fingers = new Map<number, Point>();
  let moved = 0;
  let spread = 0;
  let centre: Point | null = null;

  const at = (e: PointerEvent | WheelEvent): Point => {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };
  const cursor = (name: string) => (area.style.cursor = name);

  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    area.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, at(e));
    moved = fingers.size === 1 ? 0 : Infinity;
    spread = 0;
    centre = null;
  }

  function move(e: PointerEvent) {
    const p = at(e);
    const from = fingers.get(e.pointerId);
    if (!from) {
      if (e.pointerType !== "mouse") return;
      const post = scene.hit(p);
      const hive = scene.hitPatch(p);
      if (hive) scene.comeNear(hive);
      cursor(post || hive ? "pointer" : "grab");
      return on.onHover(post);
    }
    fingers.set(e.pointerId, p);
    moved += Math.abs(p.x - from.x) + Math.abs(p.y - from.y);
    if (fingers.size === 2) return pinch();
    if (moved <= TAP_MOVES || fingers.size > 2) return;
    cursor("grabbing");
    on.onHover(null);
    scene.drag(p.x - from.x, p.y - from.y);
  }

  function pinch() {
    const [a, b] = [...fingers.values()];
    const gap = Math.hypot(a.x - b.x, a.y - b.y);
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (spread && centre) {
      scene.zoom(gap / spread, middle);
      scene.drag(middle.x - centre.x, middle.y - centre.y);
    }
    spread = gap;
    centre = middle;
  }

  function up(e: PointerEvent) {
    if (!fingers.delete(e.pointerId)) return;
    spread = 0;
    centre = null;
    cursor("grab");
    if (e.type !== "pointerup" || moved > TAP_MOVES) return;
    const post = scene.hit(at(e));
    const hive = post === null ? scene.hitPatch(at(e)) : null;
    if (hive) on.onPickHive(hive);
    else on.onPick(post);
  }

  const leave = () => on.onHover(null);
  function wheel(e: WheelEvent) {
    e.preventDefault();
    const amount = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    scene.zoom(Math.exp(-Math.max(-120, Math.min(120, amount)) / 500), at(e));
  }

  area.addEventListener("pointerdown", down);
  area.addEventListener("pointermove", move);
  area.addEventListener("pointerup", up);
  area.addEventListener("pointercancel", up);
  area.addEventListener("pointerleave", leave);
  area.addEventListener("wheel", wheel, { passive: false });
  return () => {
    area.removeEventListener("pointerdown", down);
    area.removeEventListener("pointermove", move);
    area.removeEventListener("pointerup", up);
    area.removeEventListener("pointercancel", up);
    area.removeEventListener("pointerleave", leave);
    area.removeEventListener("wheel", wheel);
  };
}
