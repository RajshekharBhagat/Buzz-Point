import { heatColour, heatWord } from "@/lib/hive/colour";
import { cn } from "@/lib/utils";

const BLOCKS = 8;

/** Warmth from 0 to 1, as a word and as a bar of blocks. */
const HeatMeter = ({ warmth, className }: { warmth: number; className?: string }) => {
  const lit = Math.ceil((warmth - 0.05) * BLOCKS);
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: BLOCKS }, (_, i) => (
          <span
            key={i}
            className="h-3 w-2 bg-border"
            style={i < lit ? { background: heatColour(warmth) } : undefined}
          />
        ))}
      </span>
      <span>{heatWord(warmth)}</span>
    </span>
  );
};

export default HeatMeter;
