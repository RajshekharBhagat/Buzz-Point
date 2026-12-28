import { heatColour } from "@/lib/hive/colour";
import Hex from "./Hex";

const HeatLegend = () => (
  <div>
    <div aria-hidden className="flex">
      {[0, 0.25, 0.5, 0.75, 1].map((warmth) => (
        <Hex key={warmth} colour={heatColour(warmth)} className="-mr-1 h-10 w-9" />
      ))}
    </div>
    <p className="mt-2.5">
      Votes and replies warm a post up. Left alone it cools down, losing half its heat every two and a half hours. The
      redder the cell, the busier the post.
    </p>
  </div>
);

export default HeatLegend;
