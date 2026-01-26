import { useGetTopHives } from "@/hooks/use-hive";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import TopHivesSkeleton from "./TopHiveSkeleton";

const TopHives = () => {
  const { data: topHives, isLoading } = useGetTopHives();
  if (isLoading) {
    return <TopHivesSkeleton />;
  }
  return (
    <div className="bg-card border border-border md:rounded-lg shadow-sm overflow-hidden">
      <h1 className="bg-primary/5 px-3 py-3 text-center font-semibold text-sm border-b border-border">
        Top Hives
      </h1>
      <ul className="w-full flex flex-col divide-y divide-border">
        {topHives?.map((hive) => (
          <Link
            key={hive._id.toString()}
            href={`/h/${hive.name}`}
            className="w-full flex flex-col px-3 py-3 hover:bg-muted/50 transition-colors group"
          >
            <span className="flex w-full items-center justify-between gap-2">
              <h1 className="font-semibold text-sm text-foreground truncate">
                h/{hive.name}
              </h1>
              <span className="flex items-center gap-2 text-muted-foreground">
                <p className="text-xs shrink-0">
                  {hive.subscriberCount}
                </p>
                <ChevronRightIcon className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
              </span>
            </span>
            {hive.description && (
              <p className="text-muted-foreground text-xs mt-1 line-clamp-2">
                {hive.description}
              </p>
            )}
          </Link>
        ))}
      </ul>
    </div>
  );
};

export default TopHives;
