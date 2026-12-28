import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" className="grid gap-4 p-5 pt-16">
      <span className="sr-only">Loading the post</span>
      <Skeleton className="h-10 w-1/2" />
      <Skeleton className="h-9 w-5/6" />
      <Skeleton className="h-24" />
    </div>
  );
}
