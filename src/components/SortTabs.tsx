"use client";
import { SORT_LABELS, Sort, SORTS } from "@/lib/hive/sorts";
import { cn } from "@/lib/utils";

interface SortTabsProps {
  value: Sort;
  onChange: (sort: Sort) => void;
}

/** On the white bar above the posts, beside the map and in the list. */
const SortTabs = ({ value, onChange }: SortTabsProps) => (
  <div role="group" aria-label="Order of posts" className="flex flex-1 gap-1">
    {SORTS.map((sort) => (
      <button
        key={sort}
        type="button"
        aria-pressed={sort === value}
        onClick={() => onChange(sort)}
        className={cn("h-11 flex-1 rounded-md px-2 font-semibold", sort === value ? "bg-ink text-white" : "hover:bg-tint")}
      >
        {SORT_LABELS[sort]}
      </button>
    ))}
  </div>
);

export default SortTabs;
