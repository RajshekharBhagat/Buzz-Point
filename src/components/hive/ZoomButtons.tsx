type ZoomButtonsProps = { onZoom(factor: number): void; onFit(): void };

const Button = ({ label, path, onClick }: { label: string; path: string; onClick(): void }) => (
  <button type="button" aria-label={label} onClick={onClick} className="grid h-11 w-11 place-items-center rounded-md bg-ink text-white">
    <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current stroke-2">
      <path d={path} />
    </svg>
  </button>
);

export default function ZoomButtons({ onZoom, onFit }: ZoomButtonsProps) {
  return (
    <div className="pointer-events-auto absolute bottom-3 left-3 flex gap-1 sm:left-4 lg:bottom-4 lg:flex-col">
      <Button label="Zoom in" path="M8 2v12M2 8h12" onClick={() => onZoom(1.35)} />
      <Button label="Zoom out" path="M2 8h12" onClick={() => onZoom(1 / 1.35)} />
      <Button label="Show the whole hive" path="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" onClick={onFit} />
    </div>
  );
}
