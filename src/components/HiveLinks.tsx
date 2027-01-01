"use client";
import Link from "next/link";
import { useGetTopHives } from "@/hooks/use-hive";
import { hivePath } from "@/lib/paths";

/** The biggest hives in one row, above the map of every hive. It scrolls sideways when they do not fit. */
const HiveLinks = () => {
  const { data: hives } = useGetTopHives();
  if (!hives?.length) return <div className="flex-1" />;
  return (
    <nav aria-label="Hives" className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
      <ul className="flex gap-1">
        {hives.map((hive) => (
          <li key={hive._id} className="shrink-0">
            <Link
              href={`${hivePath(hive.name)}?view=map`}
              className="flex min-h-11 items-center rounded-md px-3 font-semibold hover:bg-tint focus-visible:-outline-offset-2"
            >
              h/{hive.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default HiveLinks;
