/** As tall as the window under the site's name, however short that is: nothing at the bottom is ever cut off. */
export const fill = "relative flex h-[calc(100dvh-3.5rem)] flex-col";
/** The list fills the room where the map would be, and its side panel has the place of the ranked list. */
export const frame = "grid grid-cols-1 gap-4 px-3 pb-4 sm:px-4 lg:grid-cols-[minmax(0,1fr)_400px]";
export const main = "mx-auto w-full min-w-0 max-w-[1040px]";
/** Sticks under the white bar. It starts 172px down, so it is short enough to end inside the window there too. */
export const side = "sticky top-[132px] hidden h-fit max-h-[calc(100dvh-188px)] overflow-y-auto lg:block";

interface BesideListProps {
  label: string;
  panel: React.ReactNode;
  children: React.ReactNode;
}

const BesideList = ({ label, panel, children }: BesideListProps) => (
  <div className={frame}>
    <div className={main}>{children}</div>
    <aside aria-label={label} className={side}>
      {panel}
    </aside>
  </div>
);

export default BesideList;
