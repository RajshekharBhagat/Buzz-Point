import { useState } from "react";
import { SAMPLE_CHAT } from "@/lib/hive/sampleChat";
import { cn } from "@/lib/utils";
import DemoPanel from "./DemoPanel";

type Props = { onClose(): void; onSeal(title: string, text: string): void };

/** Choose messages, give them a title, and they become a cell. */
export default function DemoChat({ onClose, onSeal }: Props) {
  const [chosen, setChosen] = useState<ReadonlySet<number>>(new Set());
  const [title, setTitle] = useState("");

  const toggle = (i: number) =>
    setChosen((now) => {
      const next = new Set(now);
      if (!next.delete(i)) next.add(i);
      return next;
    });

  const seal = (e: React.FormEvent) => {
    e.preventDefault();
    const text = SAMPLE_CHAT.filter((_, i) => chosen.has(i)).map(([who, said]) => `${who}: ${said}`).join("\n");
    onSeal(title.trim(), text);
  };

  return (
    <DemoPanel
      title="Live chat"
      note="Sample messages. Choose the good ones and seal them into a post."
      onClose={onClose}
      footer={
        chosen.size > 0 && (
          <form onSubmit={seal} className="grid gap-2 bg-ink p-3 text-white">
            <label htmlFor="seal-title" className="font-semibold">
              {chosen.size === 1 ? "1 message chosen" : `${chosen.size} messages chosen`}
            </label>
            <input
              id="seal-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give the post a title"
              minLength={3}
              maxLength={60}
              required
              autoComplete="off"
              className="h-11 rounded-md bg-white px-3 text-ink focus-visible:outline-wax"
            />
            <button className="h-11 rounded-md bg-hot font-semibold text-white">Seal into a cell</button>
          </form>
        )
      }
    >
      <ul className="-mx-3 grid gap-1">
        {SAMPLE_CHAT.map(([who, said], i) => (
          <li key={i}>
            <button
              type="button"
              aria-pressed={chosen.has(i)}
              onClick={() => toggle(i)}
              className={cn("w-full rounded-md px-3 py-2 text-left", chosen.has(i) ? "bg-wax" : "hover:bg-tint")}
            >
              <b className="block text-sm">{who}</b>
              {said}
            </button>
          </li>
        ))}
      </ul>
    </DemoPanel>
  );
}
