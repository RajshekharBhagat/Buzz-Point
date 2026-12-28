import { useEffect, useRef } from "react";

/** Covers the list on a wide screen and most of a phone. Escape closes it. */
export default function DemoPanel({ title, note, onClose, children, footer }: {
  title: string;
  note: string;
  onClose(): void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [title]);
  return (
    <aside
      aria-label={title}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="absolute inset-x-0 bottom-0 z-20 flex h-[70%] flex-col rounded-t-md bg-white max-lg:border-t-4 max-lg:border-ink lg:inset-x-auto lg:bottom-[6.5rem] lg:right-4 lg:top-14 lg:h-auto lg:w-[360px] lg:rounded-md"
    >
      <header className="flex items-start gap-2 border-b py-3 pl-5 pr-2">
        <div className="min-w-0 flex-1">
          <h2 ref={heading} tabIndex={-1} className="break-words font-pixel text-2xl leading-tight outline-none">{title}</h2>
          <p className="mt-1 text-sm text-soft">{note}</p>
        </div>
        <button type="button" onClick={onClose} className="h-11 rounded-md px-3 font-semibold hover:bg-tint">Close</button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
      {footer}
    </aside>
  );
}
