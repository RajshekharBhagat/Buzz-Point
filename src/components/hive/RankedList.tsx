"use client";
import { memo, useRef, useState } from "react";
import type { VoteType } from "../../../types/vote";
import { warmth } from "@/lib/hive/heat";
import type { Moment, MomentPost } from "@/lib/hive/moment";
import type { Sort } from "@/lib/hive/sorts";
import { ago, plural } from "@/lib/hive/words";
import { cn } from "@/lib/utils";
import HeatCell from "../HeatCell";
import SortTabs from "../SortTabs";
import VoteButton from "../VoteButton";

const PAGE = 30;

type RowProps = {
  post: MomentPost;
  /** shown where posts of several hives are together */
  hive: string | null;
  place: number;
  heat: number;
  age: string | null;
  active: boolean;
  onHighlight(postId: string | null): void;
  onOpen(postId: string): void;
  onVote(postId: string, type: VoteType): void;
};

const Row = memo(function Row({ post, hive, place, heat, age, active, onHighlight, onOpen, onVote }: RowProps) {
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
        <span className="row-span-2">
          <HeatCell warmth={heat} place={place} />
        </span>
        <span className="line-clamp-2 break-words font-semibold leading-tight">{post.title}</span>
        <span className="truncate text-[13px] text-soft">{facts}</span>
      </button>
      <VoteButton
        label={`Upvote ${post.title}, ${plural(post.score, "vote")}`}
        count={post.score}
        isOn={post.voted}
        onClick={() => onVote(post.id, "upVote")}
      />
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
  /** on small screens the list is a sheet that can be put away */
  isOpen: boolean;
  onToggle(): void;
  onHighlight(postId: string | null): void;
  onOpen(postId: string): void;
  onVote(postId: string, type: VoteType): void;
};

/** The posts next to the map. It says everything the map shows, so it is also the way in for screen readers. */
export default function RankedList(props: RankedListProps) {
  const { label, showHives, moment, order, sort, onSort, hold, holdBriefly, highlighted, isOpen, onToggle, onHighlight, onOpen, onVote } = props;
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
        "pointer-events-auto flex min-h-0 flex-col overflow-hidden rounded-t-lg bg-white lg:mb-4 lg:mr-4 lg:h-auto lg:w-[400px] lg:rounded-lg",
        isOpen ? "h-[48%]" : "h-auto"
      )}
    >
      <div className="flex items-center gap-1 border-b border-border p-2">
        <SortTabs
          value={sort}
          onChange={(next) => {
            onSort(next);
            setCount(PAGE);
            scroller.current?.scrollTo({ top: 0 });
          }}
        />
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
