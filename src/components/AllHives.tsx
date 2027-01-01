import Link from "next/link";

const look =
  "flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg border-2 border-ink px-2.5 font-semibold hover:bg-white sm:px-3";

/** Out of a hive, back to all of them. The map does this itself, so that it can zoom out on the way. */
const AllHives = ({ onClick }: { onClick?: () => void }) => {
  const inside = (
    <>
      <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-current">
        <path d="M5 0l4 2.3v4.6L5 9.2 1 6.9V2.3zM12 7l3.5 2v4L12 15l-3.5-2V9z" />
      </svg>
      <span className="max-sm:sr-only">All hives</span>
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={look}>
      {inside}
    </button>
  ) : (
    <Link href="/?view=list" className={look}>
      {inside}
    </Link>
  );
};

export default AllHives;
