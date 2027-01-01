"use client";
import { memo, useRef, useState } from "react";
import type { VoteType } from "../../../types/vote";
import { warmth } from "@/lib/hive/heat";
import type { Moment, MomentPost } from "@/lib/hive/moment";
import { SORT_LABELS, Sort, SORTS } from "@/lib/hive/sorts";
import { ago, num, plural } from "@/lib/hive/words";
import { cn } from "@/lib/utils";
import { heatColour, textOnHeat } from "./canvas/hex";

const PAGE = 30;

type RowProps = {
  post: MomentPost;
  /** shown where posts of several hives are together */
  hive: string | null;
  place: number;
  heat: number;
  age: string | null;
  active: boolean;
  canVote: boolean;
  onHighlight(postId: string | null): void;
  onOpen(postId: string): void;
  onVote(postId: string, type: VoteType): void;
};

const Row = memo(function Row({ post, hive, place, heat, age, active, canVote, onHighlight, onOpen, onVote }: RowProps) {
  const facts = [hive, post.author, age, plural(post.replies, "reply", "replies")].filter(Boolean).join(", ");
  return (
    <li
      className={cn("flex items-center gap-1 rounded-md", active && "bg-tint")}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHighlight(post.id)}
      onFocus={() => onHighlight(post.id)}
    >
      <button
        type="button"
        onClick={() => onOpen(post.id)}
        className="grid min-h-14 min-w-0 flex-1 grid-cols-[34px_1fr] items-center gap-x-2.5 rounded-md px-2 py-1.5 text-left focus-visible:-outline-offset-2"
      >
        <span
          aria-hidden
          className="row-span-2 grid h-[38px] w-[34px] place-items-center text-sm font-bold [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"
          style={{ background: heatColour(heat), color: textOnHeat(heat) }}
        >
          {place}
        </span>
        <span className="line-clamp-2 break-words font-semibold leading-tight">{post.title}</span>
        <span className="truncate text-[13px] text-soft">{facts}</span>
      </button>
      <button
        type="button"
        aria-pressed={post.voted}
        aria-label={`Upvote ${post.title}, ${plural(post.votes, "vote")}`}
        disabled={!canVote}
        onClick={() => onVote(post.id, "upVote")}
        className={cn(
          "grid h-12 w-12 shrink-0 place-content-center justify-items-center gap-1 rounded-md text-sm font-bold tabular-nums leading-none focus-visible:-outline-offset-2",
          post.voted ? "bg-hot text-white" : "text-hot",
          canVote && !post.voted && "hover:bg-tint",
          !canVote && !post.voted && "text-soft"
        )}
      >
        <span aria-hidden className="h-0 w-0 border-x-[7px] border-b-[10px] border-x-transparent border-b-current" />
        {num(post.votes)}
      </button>
    </li>
  );
});

type RankedListProps = {
  label: string;
  /** say which hive each post is from */
  showHives: boolean;
  moment: Moment;
  order: string[];
  sort: Sort;
  onSort(sort: Sort): void;
  hold(on: boolean): void;
  holdBriefly(): void;
  highlighted: string | null;
  canVote: boolean;
  /** on small screens the list is a sheet that can be put away */
  isOpen: boolean;
  onToggle(): void;
  onHighlight(postId: string | null): void;
  onOpen(postId: string): void;
  onVote(postId: string, type: VoteType): void;
};

/** The posts next to the map. It says everything the map shows, so it is also the way in for screen readers. */
export default function RankedList(props: RankedListProps) {
  const { label, showHives, moment, order, sort, onSort, hold, holdBriefly, highlighted, canVote, isOpen, onToggle, onHighlight, onOpen, onVote } = props;
  const [count, setCount] = useState(PAGE);
  const listRef = useRef<HTMLOListElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const posts = order.flatMap((id) => moment.posts.get(id) ?? []);

  const release = () => {
    // a mouse click also leaves focus behind; only keyboard focus means someone is still here
    if (!listRef.current?.querySelector(":focus-visible")) hold(false);
    onHighlight(null);
  };

  return (
    <section
      aria-label={label}
      className={cn(
        "pointer-events-auto flex min-h-0 flex-col overflow-hidden rounded-t-lg bg-white lg:mb-4 lg:mr-4 lg:h-auto lg:w-[360px] lg:rounded-lg",
        isOpen ? "h-[48%]" : "h-auto"
      )}
    >
      <div className="flex items-center gap-1 border-b border-border p-2">
        <div role="group" aria-label="Order of posts" className="flex flex-1 gap-1">
          {SORTS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === sort}
              onClick={() => {
                onSort(s);
                setCount(PAGE);
                scroller.current?.scrollTo({ top: 0 });
              }}
              className={cn(
                "h-11 flex-1 rounded-md px-2 font-semibold",
                s === sort ? "bg-ink text-white" : "hover:bg-tint"
              )}
            >
              {SORT_LABELS[s]}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className="h-11 shrink-0 rounded-md px-3 font-semibold underline underline-offset-4 lg:hidden"
        >
          {isOpen ? "Hide posts" : "Show posts"}
        </button>
      </div>
      <div
        ref={scroller}
        className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain p-2", !isOpen && "max-lg:hidden")}
        onPointerEnter={(e) => e.pointerType === "mouse" && hold(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && release()}
        onFocus={(e) => e.target.matches(":focus-visible") && hold(true)}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget)) return;
          if (!e.currentTarget.matches(":hover")) hold(false);
          onHighlight(null);
        }}
        onTouchStart={holdBriefly}
        onTouchMove={holdBriefly}
        onScroll={(e) => {
          const box = e.currentTarget;
          if (count < posts.length && box.scrollHeight - box.scrollTop - box.clientHeight < 600) setCount(count + PAGE);
        }}
      >
        <ol ref={listRef}>
          {posts.slice(0, count).map((post, i) => (
            <Row
              key={post.id}
              post={post}
              hive={showHives && post.hive ? `h/${post.hive}` : null}
              place={i + 1}
              heat={Math.round(warmth(post.hotKey, moment.at, moment.scale) * 50) / 50}
              age={post.createdAt === null ? null : ago(post.createdAt, moment.at)}
              active={post.id === highlighted}
              canVote={canVote}
              onHighlight={onHighlight}
              onOpen={onOpen}
              onVote={onVote}
            />
          ))}
        </ol>
        {!posts.length && <p className="p-3">No posts yet.</p>}
        {count < posts.length && (
          <button type="button" onClick={() => setCount(count + PAGE)} className="h-11 w-full rounded-md font-semibold hover:bg-tint">
            Show more
          </button>
        )}
      </div>
    </section>
  );
}
