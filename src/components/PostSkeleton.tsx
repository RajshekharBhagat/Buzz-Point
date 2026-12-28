import { Skeleton } from "@/components/ui/skeleton";

export default function PostSkeleton({ rows = 1 }: { rows?: number }) {
  return (
    <div aria-hidden className="grid gap-2.5">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[164px] gap-4 rounded-lg bg-white p-4">
          <Skeleton className="h-11 w-10" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-1/4" />
          </div>
        </div>
      ))}
    </div>
  );
}
