import Link from "next/link";
import { cn } from "@/lib/utils";

interface ViewSwitchProps {
  views: { label: string; href: string; isCurrent: boolean }[];
  className?: string;
}

/** Map or list. Both are addresses, so Back and shared links keep the view. */
const ViewSwitch = ({ views, className }: ViewSwitchProps) => (
  <nav aria-label="View" className={cn("flex rounded-lg p-0.5", className)}>
    {views.map(({ label, href, isCurrent }) => (
      <Link
        key={label}
        href={href}
        scroll={false}
        aria-current={isCurrent ? "page" : undefined}
        className={cn(
          "grid min-h-11 flex-1 place-items-center rounded-md px-4 font-semibold sm:px-6",
          isCurrent ? "bg-ink text-white" : "hover:bg-tint"
        )}
      >
        {label}
      </Link>
    ))}
  </nav>
);

export default ViewSwitch;
