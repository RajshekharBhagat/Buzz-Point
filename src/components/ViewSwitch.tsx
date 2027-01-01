import Link from "next/link";
import { cn } from "@/lib/utils";

export type View = { label: string; href: string; isCurrent: boolean };

interface ViewSwitchProps {
  views: View[];
  label?: string;
  className?: string;
}

/** Ways to look at the same thing. Each is an address, so Back and shared links keep the view. */
const ViewSwitch = ({ views, label = "View", className }: ViewSwitchProps) => (
  <nav aria-label={label} className={cn("flex shrink-0 rounded-lg p-0.5", className)}>
    {views.map(({ label, href, isCurrent }) => (
      <Link
        key={href}
        href={href}
        scroll={false}
        aria-current={isCurrent ? "page" : undefined}
        className={cn(
          "grid min-h-11 flex-1 place-items-center rounded-md px-4 font-semibold sm:px-6",
          isCurrent ? "bg-ink text-white" : "hover:bg-wax"
        )}
      >
        {label}
      </Link>
    ))}
  </nav>
);

export default ViewSwitch;
