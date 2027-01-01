import { cn } from "@/lib/utils";

interface PlaceBarProps {
  title: React.ReactNode;
  /** use p where the page below has a heading of its own */
  as?: "h1" | "p";
  /** one short line under the title */
  children?: React.ReactNode;
  before?: React.ReactNode;
  after?: React.ReactNode;
  className?: string;
}

/** Where you are: the same line in the same place above every map, list and page. */
const PlaceBar = ({ title, as: Title = "h1", children, before, after, className }: PlaceBarProps) => (
  <div className={cn("flex min-h-14 items-center gap-2 bg-wax px-3 py-1.5 sm:gap-3 sm:px-4", className)}>
    {before}
    <div className="min-w-0 flex-1">
      <Title className="truncate font-pixel text-[22px] leading-tight sm:text-[26px] sm:leading-none">{title}</Title>
      <p className="truncate text-sm leading-tight">{children}</p>
    </div>
    {after}
  </div>
);

export default PlaceBar;
