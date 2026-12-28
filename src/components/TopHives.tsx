"use client";
import Link from "next/link";
import { useGetTopHives } from "@/hooks/use-hive";
import { hivePath } from "@/lib/paths";
import Bee from "./Bee";
import Hex from "./Hex";
import { Skeleton } from "./ui/skeleton";

const ON_PHONES = 6;

/** The hives with the most members. */
const TopHives = () => {
  const { data: hives, isLoading, isError } = useGetTopHives();
  if (isError || (hives && !hives.length)) return null;
  return (
    <section aria-labelledby="top-hives" className="lg:rounded-lg lg:bg-white lg:p-2">
      <h2 id="top-hives" className="sr-only px-3 pb-2 pt-3 font-pixel text-[25px] leading-none lg:not-sr-only lg:px-3 lg:pb-2 lg:pt-3">
        Hives
      </h2>
      {isLoading && (
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:p-3">
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
          <Skeleton className="h-11" />
        </div>
      )}
      {/* short labels in a row on phones, so the posts stay in sight */}
      <ul className="flex flex-wrap gap-2 lg:block">
        {hives?.map((hive, i) => (
          <li key={hive._id} className={i < ON_PHONES ? "min-w-0" : "max-lg:hidden"}>
            <Link href={hivePath(hive.name)} className="flex min-h-11 items-center gap-3 rounded-lg bg-white px-3 hover:bg-tint lg:p-2.5">
              <Hex colour="hsl(var(--wax))" className="max-lg:hidden">
                <Bee name={hive.name} className="w-9" />
              </Hex>
              <span className="min-w-0 leading-snug">
                <span className="block truncate font-bold">h/{hive.name}</span>
                <span className="block text-sm text-soft max-lg:hidden">
                  {hive.subscriberCount} {hive.subscriberCount === 1 ? "member" : "members"}
                </span>
                {hive.description && <span className="line-clamp-2 text-sm max-lg:hidden">{hive.description}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default TopHives;
