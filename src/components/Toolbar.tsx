import ViewSwitch, { View } from "./ViewSwitch";

interface ToolbarProps {
  views: View[];
  children: React.ReactNode;
}

/** The white bar under the site's name. It stays in place while the views below it change. */
const Toolbar = ({ views, children }: ToolbarProps) => (
  <div className="sticky top-14 z-30 flex items-center gap-2 bg-white px-3 py-1.5 sm:gap-3 sm:px-4">
    <ViewSwitch views={views} className="bg-tint" />
    {children}
  </div>
);

export default Toolbar;
