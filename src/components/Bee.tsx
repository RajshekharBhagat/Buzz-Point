const ROWS = [
  "..ww.ww....",
  "..wwwww....",
  "...www.....",
  "..kkokkoo..",
  ".kkokkooeo.",
  "okkokkoooo.",
  ".kkokkooo..",
  "..kkokko...",
];
const BODIES = ["#c01840", "#7a3cc2", "#0f6b52", "#a34509", "#7a4f33", "#b0246f", "#4f680f", "#a3281c"];

const PIXELS = ROWS.flatMap((row, y) =>
  [...row].flatMap((kind, x) => (kind === "." ? [] : [{ kind, x, y }]))
);

/** Everyone gets the same bee every time, chosen by their name. */
export function beeColour(name: string) {
  let sum = 7;
  for (const letter of name) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0;
  return BODIES[sum % BODIES.length];
}

interface BeeProps {
  name?: string;
  /** an ink edge, which the white wings need on white paper */
  edge?: boolean;
  className?: string;
}

const Bee = ({ name = "", edge, className }: BeeProps) => {
  const body = beeColour(name);
  return (
    <svg viewBox="-1 -1 13 10" shapeRendering="crispEdges" aria-hidden className={className}>
      {edge && PIXELS.map(({ x, y }) => (
        <rect key={`${x}-${y}`} x={x - 0.5} y={y - 0.5} width={2} height={2} fill="#2b1205" />
      ))}
      {PIXELS.map(({ kind, x, y }) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={1.02}
          height={1.02}
          fill={kind === "k" ? body : kind === "o" ? "#2b1205" : "#fff"}
        />
      ))}
    </svg>
  );
};

export default Bee;
