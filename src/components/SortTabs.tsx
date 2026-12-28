"use client";
import { SORT_LABELS, Sort, SORTS } from "@/lib/hive/sorts";
import { cn } from "@/lib/utils";

interface SortTabsProps {
  value: Sort;
  onChange: (sort: Sort) => void;
}

const SortTabs = ({ value, onChange }: SortTabsProps) => (
  <div role="group" aria-label="Order of posts" className="flex gap-1">
    {SORTS.map((sort) => (
      <button
        key={sort}
        type="button"
        aria-pressed={sort === value}
        onClick={() => onChange(sort)}
        className={cn(
          "h-11 min-w-[76px] flex-1 rounded-lg border-2 border-ink px-3 font-semibold transition-colors",
          sort === value ? "bg-ink text-white" : "hover:bg-white"
        )}
      >
        {SORT_LABELS[sort]}
      </button>
    ))}
  </div>
);

export default SortTabs;
