"use client";
import Link from "next/link";
import { useGetTopHives } from "@/hooks/use-hive";
import { hivePath } from "@/lib/paths";
import Bee from "./Bee";
import Hex from "./Hex";
import { Skeleton } from "./ui/skeleton";

/** The hives with the most members. */
const TopHives = () => {
  const { data: hives, isLoading, isError } = useGetTopHives();
  if (isError || (hives && !hives.length)) return null;
  return (
    <section aria-labelledby="top-hives" className="rounded-lg bg-white p-2">
      <h2 id="top-hives" className="px-3 pb-2 pt-3 font-pixel text-[25px] leading-none">
        Hives
      </h2>
      {isLoading && (
        <div className="grid gap-2 p-3">
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
        </div>
      )}
      <ul>
        {hives?.map((hive) => (
          <li key={hive._id}>
            <Link href={hivePath(hive.name)} className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-tint focus-visible:-outline-offset-2">
              <Hex colour="hsl(var(--wax))">
                <Bee name={hive.name} className="w-9" />
              </Hex>
              <span className="min-w-0 leading-snug">
                <span className="block truncate font-bold">h/{hive.name}</span>
                <span className="block text-sm text-soft">
                  {hive.subscriberCount} {hive.subscriberCount === 1 ? "member" : "members"}
                </span>
                {hive.description && <span className="line-clamp-2 text-sm">{hive.description}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default TopHives;
