import { heatColour, textOnHeat } from "@/lib/hive/colour";

/** The cell at the start of a row: its colour is the heat, its number the place in the list. */
const HeatCell = ({ warmth, place }: { warmth: number; place?: number }) => (
  <span
    aria-hidden
    className="grid h-[38px] w-[34px] shrink-0 place-items-center text-sm font-bold tabular-nums [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"
    style={{ background: heatColour(warmth), color: textOnHeat(warmth) }}
  >
    {place}
  </span>
);

export default HeatCell;
