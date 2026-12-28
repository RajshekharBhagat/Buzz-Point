import { cn } from "@/lib/utils";

interface HexProps {
  /** any CSS colour; without it the current text colour is used */
  colour?: string;
  ring?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/** One cell of the honeycomb. Purely decorative: say what it means in text. */
export default function Hex({ colour, ring, className, children }: HexProps) {
  return (
    <span className={cn("relative inline-grid h-12 w-11 shrink-0 place-items-center", className)}>
      <svg viewBox="0 0 44 48" aria-hidden className="absolute inset-0 size-full">
        <polygon
          points="22,2 42,13 42,35 22,46 2,35 2,13"
          fill={colour ?? "currentColor"}
          stroke={ring ? "hsl(var(--ink))" : "none"}
          strokeWidth={4}
        />
      </svg>
      {children && <span className="relative">{children}</span>}
    </span>
  );
}
