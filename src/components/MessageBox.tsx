"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "../../types/live";
import { beeColour } from "./Bee";
import { Button } from "./ui/button";

interface MessageBoxProps {
  messages: ChatMessage[];
  picked: ReadonlySet<string>;
  onToggle: (id: string) => void;
}

const nameOf = (message: ChatMessage) => message.author?.username || message.author?.name || "member";
const timeOf = (date: Date) => date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function dayOf(date: Date) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === new Date().toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { month: "long", day: "numeric" });
}

const NEAR_END = 120;

const MessageBox = ({ messages, picked, onToggle }: MessageBoxProps) => {
  const box = useRef<HTMLDivElement>(null);
  const atEnd = useRef(true);
  const [missed, setMissed] = useState(false);
  // one stop for the Tab key; the arrow keys move between messages
  const [current, setCurrent] = useState<string | null>(null);
  const last = messages.at(-1)?._id;
  const tabStop = messages.some((message) => message._id === current) ? current : last;

  const toEnd = () => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
    setMissed(false);
  };

  // follow the conversation, unless someone has scrolled up to read
  useEffect(() => {
    if (atEnd.current) toEnd();
    else setMissed(true);
  }, [last]);

  const move = (event: React.KeyboardEvent, id: string) => {
    const step = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = messages[messages.findIndex((message) => message._id === id) + step];
    if (next) document.getElementById(`pick-${next._id}`)?.focus();
  };

  // Once something is picked the whole message can be tapped. A press that
  // selected text is left alone, and scrolling never counts as a click.
  const tap = (id: string) => {
    if (picked.size && window.getSelection()?.isCollapsed !== false) onToggle(id);
  };

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={box}
        onScroll={({ currentTarget: at }) => {
          atEnd.current = at.scrollHeight - at.scrollTop - at.clientHeight < NEAR_END;
          if (atEnd.current) setMissed(false);
        }}
        role="group"
        aria-label="Messages. Pick some with the space bar to seal them into a post."
        className="h-full overflow-y-auto overscroll-contain px-1.5 py-3 sm:px-3"
      >
        {messages.map((message, i) => {
          const date = new Date(message.createdAt);
          const before = messages[i - 1];
          const isNewDay = !before || new Date(before.createdAt).toDateString() !== date.toDateString();
          const isSamePerson = !isNewDay && before?.user === message.user;
          const isPicked = picked.has(message._id);
          return (
            <Fragment key={message._id}>
              {isNewDay && <p className="px-3 py-3 text-center text-sm font-bold">{dayOf(date)}</p>}
              <div
                onClick={() => tap(message._id)}
                className={cn(
                  "group flex rounded-lg pr-3",
                  isPicked ? "bg-tint" : "hover:bg-[#fffaf0]",
                  picked.size > 0 && "cursor-pointer",
                  !isSamePerson && i > 0 && "mt-1.5"
                )}
              >
                <label
                  onClick={(event) => event.stopPropagation()}
                  className="relative grid size-11 shrink-0 cursor-pointer place-items-center self-start rounded-lg has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-ink"
                >
                  <input
                    id={`pick-${message._id}`}
                    type="checkbox"
                    className="sr-only"
                    checked={isPicked}
                    tabIndex={message._id === tabStop ? 0 : -1}
                    onFocus={() => setCurrent(message._id)}
                    onKeyDown={(event) => move(event, message._id)}
                    onChange={() => onToggle(message._id)}
                    aria-label={`${nameOf(message)}: ${message.content}`}
                  />
                  <svg viewBox="0 0 22 24" aria-hidden className="h-[22px] w-5">
                    <polygon
                      points="11,1.5 20.5,6.8 20.5,17.2 11,22.5 1.5,17.2 1.5,6.8"
                      fill={isPicked ? "hsl(var(--wax))" : "#fff"}
                      strokeWidth={2.5}
                      className={isPicked ? "stroke-ink" : "stroke-input group-hover:stroke-ink"}
                    />
                    {isPicked && <path d="m6.5 12 3.2 3.4 6-6.6" fill="none" stroke="hsl(var(--ink))" strokeWidth={2.8} />}
                  </svg>
                </label>
                <div className="min-w-0 flex-1 py-[9px]">
                  {!isSamePerson && (
                    <p className="flex items-baseline gap-2 leading-tight">
                      <span className="font-bold" style={{ color: beeColour(nameOf(message)) }}>
                        {nameOf(message)}
                      </span>
                      <time dateTime={message.createdAt} className="text-sm text-soft">
                        {timeOf(date)}
                      </time>
                    </p>
                  )}
                  <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{message.content}</p>
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>
      {missed && (
        <Button variant="secondary" onClick={toEnd} className="absolute bottom-3 left-1/2 -translate-x-1/2">
          New messages
        </Button>
      )}
    </div>
  );
};

export default MessageBox;
