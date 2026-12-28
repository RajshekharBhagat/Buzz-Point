"use client";
import { SORT_LABELS, Sort } from "@/lib/hive/sorts";
import { cn } from "@/lib/utils";

interface SortTabsProps {
  value: Sort;
  onChange: (sort: Sort) => void;
}

const SortTabs = ({ value, onChange }: SortTabsProps) => (
  <div role="group" aria-label="Order of posts" className="flex gap-1 px-3 py-2">
    {(Object.keys(SORT_LABELS) as Sort[]).map((sort) => (
      <button
        key={sort}
        type="button"
        aria-pressed={sort === value}
        onClick={() => onChange(sort)}
        className={cn(
          "h-9 rounded-md px-4 text-sm font-semibold transition-colors",
          sort === value ? "bg-blue-600 text-white" : "text-slate-700 hover:bg-slate-200"
        )}
      >
        {SORT_LABELS[sort]}
      </button>
    ))}
  </div>
);

export default SortTabs;
