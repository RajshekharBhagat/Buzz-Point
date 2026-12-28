"use client";
import { useEffect, useRef } from "react";
import { BEE_HEIGHT, BEE_WIDTH, beeCanvas, stripeOf } from "./canvas/sprites";

/** The same bee as on the map. */
export default function BeeIcon({ id, mine = false }: { id: string; mine?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current!.getContext("2d")!;
    g.clearRect(0, 0, BEE_WIDTH, BEE_HEIGHT);
    g.drawImage(beeCanvas(stripeOf(id, mine)), 0, 0);
  }, [id, mine]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      width={BEE_WIDTH}
      height={BEE_HEIGHT}
      className="box-content h-4 w-[22px] shrink-0 rounded-sm bg-wax p-1 [image-rendering:pixelated]"
    />
  );
}
