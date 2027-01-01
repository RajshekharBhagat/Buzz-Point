import { num } from "@/lib/hive/words";
import { cn } from "@/lib/utils";

interface VoteButtonProps {
  label: string;
  count: number;
  isOn: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/** The upvote with its count, the same beside the map, in the list and under a post. */
const VoteButton = ({ label, count, isOn, disabled, onClick }: VoteButtonProps) => (
  <button
    type="button"
    aria-pressed={isOn}
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className={cn(
      "grid h-12 w-12 shrink-0 place-content-center justify-items-center gap-1 rounded-md text-sm font-bold tabular-nums leading-none focus-visible:-outline-offset-2",
      isOn ? "bg-hot text-white" : "text-hot enabled:hover:bg-tint disabled:text-soft"
    )}
  >
    <span aria-hidden className="h-0 w-0 border-x-[7px] border-b-[10px] border-x-transparent border-b-current" />
    {num(count)}
  </button>
);

export default VoteButton;
