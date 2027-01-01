import { cn } from "@/lib/utils";

/** The list fills the room where the map would be, and its side panel has the place of the ranked list. */
export const frame = "grid grid-cols-1 gap-4 px-3 pb-4 sm:px-4 lg:grid-cols-[minmax(0,1fr)_400px]";
export const main = "mx-auto w-full min-w-0 max-w-[1040px]";
/** under the site's name and the white bar */
export const side = "sticky top-[132px] hidden h-fit max-h-[calc(100dvh-148px)] lg:block";

interface BesideListProps {
  label: string;
  panel: React.ReactNode;
  children: React.ReactNode;
}

const BesideList = ({ label, panel, children }: BesideListProps) => (
  <div className={frame}>
    <div className={main}>{children}</div>
    <aside aria-label={label} className={cn(side, "overflow-y-auto")}>
      {panel}
    </aside>
  </div>
);

export default BesideList;
