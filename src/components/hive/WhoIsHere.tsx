"use client";
import { useEffect, useRef, useState } from "react";
import type { MapBee } from "../../../types/hive-map";
import { num, plural } from "@/lib/hive/words";
import BeeIcon from "./BeeIcon";

const MOST = 60;

type WhoIsHereProps = { online: number; me: MapBee | null; bees: MapBee[]; titleOf(postId: string): string | undefined };

export default function WhoIsHere({ online, me, bees, titleOf }: WhoIsHereProps) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const people = me ? [me, ...bees.filter((b) => b.id !== me.id)] : bees;
  const listed = people.slice(0, MOST);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div
      ref={box}
      className="relative"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        setOpen(false);
        box.current?.querySelector("button")?.focus();
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-11 items-center gap-2 rounded-md bg-ink px-2.5 font-semibold text-white sm:px-3"
      >
        <span className="flex max-[380px]:hidden"><BeeIcon id="here" mine /></span>
        {num(online)} here
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-10 max-h-80 w-72 overflow-y-auto rounded-lg border-2 border-ink bg-white p-2">
          <ul>
            {listed.map((bee) => {
              const title = bee.post && titleOf(bee.post);
              return (
                <li key={bee.id} className="flex items-center gap-2.5 px-2 py-1.5">
                  <BeeIcon id={bee.id} mine={bee.id === me?.id} />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate font-semibold">{bee.id === me?.id ? "You" : bee.name}</span>
                    {title && <span className="block truncate text-[13px] text-soft">{title}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
          {online > listed.length && (
            <p className="px-2 py-1.5 text-sm text-soft">
              {listed.length ? `and ${num(online - listed.length)} more` : `${plural(online, "person", "people")} at this time`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
