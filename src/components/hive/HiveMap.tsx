"use client";
import { RefObject, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import type { Direction } from "./canvas/hex";
import { attachInput } from "./canvas/input";
import { HiveScene, SceneData } from "./canvas/scene";

export type HiveMapHandle = {
  zoom(factor: number): void;
  fit(): void;
  /** the post next to this one, or null at the edge */
  next(from: string, direction: Direction): string | null;
  isOnMap(post: string): boolean;
  reveal(post: string): void;
  /** a ring around each post, for "something just happened here" */
  pulse(posts: Iterable<string>): void;
};

type HiveMapProps = SceneData & {
  ref: RefObject<HiveMapHandle | null>;
  /** the uncovered part of the map: it is centred in here, and this takes the pointer */
  area: HTMLElement | null;
  label: string;
  onHover(post: string | null): void;
  onPick(post: string | null): void;
  /** you zoomed into a hive, or chose its patch */
  onEnter?(hive: string): void;
  /** you zoomed out of the hive */
  onLeave?(): void;
  /** you may go to this map soon: a hive, or "" for the map of the hives */
  onNear?(map: string): void;
};

/** The canvas. It fills its nearest positioned parent; everything it shows comes in as props. */
export default function HiveMap({ ref, area, label, onHover, onPick, onEnter, onLeave, onNear, ...data }: HiveMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<HiveScene | null>(null);
  const handlers = useRef({ onHover, onPick, onEnter, onLeave, onNear });
  const { moment, me, names, podium, selected, highlighted, patches, from } = data;

  useLayoutEffect(() => {
    handlers.current = { onHover, onPick, onEnter, onLeave, onNear };
  });

  useLayoutEffect(() => {
    if (!area) return;
    const canvas = canvasRef.current!;
    const scene = (sceneRef.current = new HiveScene(canvas, {
      onEnter: (hive) => handlers.current.onEnter?.(hive),
      onLeave: () => handlers.current.onLeave?.(),
      onNear: (map) => handlers.current.onNear?.(map),
    }));

    const resize = () => {
      const all = canvas.getBoundingClientRect();
      const free = area.getBoundingClientRect();
      if (!all.width || !free.width || !free.height) return;
      scene.resize(all.width, all.height, { x: free.left - all.left, y: free.top - all.top, w: free.width, h: free.height });
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    sizes.observe(area);

    let onScreen = true;
    const show = () => scene.setVisible(onScreen && !document.hidden);
    const screen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      show();
    });
    screen.observe(canvas);
    document.addEventListener("visibilitychange", show);

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const calm = () => scene.setStill(motion.matches);
    calm();
    motion.addEventListener("change", calm);

    let gone = false;
    document.fonts.ready.then(() => !gone && scene.fontsReady());
    const detach = attachInput(area, canvas, scene, {
      onHover: (post) => handlers.current.onHover(post),
      onPick: (post) => handlers.current.onPick(post),
      onPickHive: (hive) => handlers.current.onEnter?.(hive),
    });

    return () => {
      gone = true;
      detach();
      sizes.disconnect();
      screen.disconnect();
      document.removeEventListener("visibilitychange", show);
      motion.removeEventListener("change", calm);
      scene.destroy();
      sceneRef.current = null;
    };
  }, [area]);

  useLayoutEffect(() => {
    sceneRef.current?.update({ moment, me, names, podium, selected, highlighted, patches, from });
  }, [area, moment, me, names, podium, selected, highlighted, patches, from]);

  useImperativeHandle(ref, () => ({
    zoom: (factor) => sceneRef.current?.zoom(factor),
    fit: () => sceneRef.current?.fit(),
    next: (from, direction) => sceneRef.current?.next(from, direction) ?? null,
    isOnMap: (post) => !!sceneRef.current?.comb.place(post),
    reveal: (post) => sceneRef.current?.reveal(post),
    pulse: (posts) => sceneRef.current?.pulse(posts),
  }), []);

  // a page that is kept in the background may lose its canvas; drawing again on return is enough
  useEffect(() => {
    const redraw = () => sceneRef.current?.fontsReady();
    window.addEventListener("pageshow", redraw);
    return () => window.removeEventListener("pageshow", redraw);
  }, []);

  return <canvas ref={canvasRef} role="img" aria-label={label} className="absolute inset-0 h-full w-full" />;
}
