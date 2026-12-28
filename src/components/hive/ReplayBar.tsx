"use client";
import { clock } from "@/lib/hive/words";
import type { useReplay } from "./useReplay";

type ReplayBarProps = {
  replay: ReturnType<typeof useReplay>;
  /** what the clock says when no replay is showing */
  liveLabel: string;
  liveNews: string;
};

const MINUTE = 60_000;
const KEY_MINUTES: Record<string, number> = { ArrowLeft: -15, ArrowDown: -15, ArrowRight: 15, ArrowUp: 15, PageDown: -120, PageUp: 120 };

export default function ReplayBar({ replay, liveLabel, liveNews }: ReplayBarProps) {
  const { moment, playing, status, news, bars, range, play, pause, scrub, goLive } = replay;
  const minutes = range ? Math.round((range.to - range.from) / MINUTE) : 1440;
  const at = moment && range ? (moment.at - range.from) / MINUTE : minutes;
  const time = moment ? clock(moment.at) : liveLabel;
  const line =
    status === "failed"
      ? "The last 24 hours could not be loaded. Try again."
      : moment
        ? news || "Nothing has happened yet"
        : liveNews;

  return (
    <section
      aria-label="Replay of the last 24 hours"
      className="pointer-events-auto relative grid grid-cols-[auto_1fr_auto] items-center gap-x-3 bg-ink px-3 pb-2.5 pt-2 text-white sm:px-4 [&_:focus-visible]:outline-white"
    >
      <p className="col-span-3 h-6 truncate text-sm" role={status === "failed" ? "alert" : undefined}>
        {line}
      </p>
      <button
        type="button"
        disabled={status === "loading"}
        onClick={playing ? pause : play}
        className="h-11 rounded-md bg-wax px-3 font-semibold text-ink disabled:opacity-60 sm:px-4"
      >
        {playing ? "Pause" : moment ? "Play" : (
          <>
            Replay<span className="max-sm:sr-only"> the day</span>
          </>
        )}
      </button>
      <div className="relative h-11 min-w-0">
        <div aria-hidden className="absolute inset-x-2 inset-y-1 flex items-end gap-px sm:gap-0.5">
          {(bars ?? Array<number>(48).fill(0)).map((share, i, all) => (
            <span
              key={i}
              className={(i + 0.5) / all.length <= at / minutes && bars ? "flex-1 bg-wax" : "flex-1 bg-wax/40"}
              style={{ height: `${6 + share * 94}%` }}
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={minutes}
          step={1}
          value={Math.round(at)}
          disabled={!range}
          aria-label="Time in the last 24 hours"
          aria-valuetext={time}
          onChange={(e) => range && scrub(e.target.value === String(minutes) ? range.to : range.from + Number(e.target.value) * MINUTE)}
          onKeyDown={(e) => {
            const by = KEY_MINUTES[e.key];
            if (!by || !range) return;
            e.preventDefault();
            scrub(range.from + (at + by) * MINUTE);
          }}
          className="absolute inset-0 m-0 h-full w-full cursor-ew-resize appearance-none bg-transparent [&::-moz-range-thumb]:h-9 [&::-moz-range-thumb]:w-2 [&::-moz-range-thumb]:rounded-none [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-ink [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:h-11 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:border-[5px] [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-ink [&::-webkit-slider-thumb]:bg-white"
        />
      </div>
      <div className="flex items-center justify-end gap-2 sm:min-w-28">
        <span className="font-bold tabular-nums">{time}</span>
        {moment && (
          <button type="button" onClick={goLive} className="h-11 rounded-md border-2 border-white px-3 font-semibold">
            <span className="max-sm:sr-only">Back to </span>
            <span className="max-sm:capitalize">live</span>
          </button>
        )}
      </div>
    </section>
  );
}
