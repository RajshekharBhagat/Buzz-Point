import { format } from "date-fns";
import HeatLegend from "./HeatLegend";

interface HiveAboutProps {
  description?: string;
  createdAt: Date;
}

const HiveAbout = ({ description, createdAt }: HiveAboutProps) => (
  <div className="rounded-lg bg-white p-5">
    <h2 className="font-pixel text-[25px] leading-none">About this hive</h2>
    {description && <p className="mt-3 [overflow-wrap:anywhere]">{description}</p>}
    <p className="mt-2 text-soft">Started {format(createdAt, "d MMMM yyyy")}</p>
    <h3 className="mb-3 mt-6 border-t border-border pt-5 font-bold">Why the cells change colour</h3>
    <HeatLegend />
  </div>
);

export default HiveAbout;
