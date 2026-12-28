import { formatTimeToNow } from "@/lib/utils";

/** The server and the browser may render a moment apart, hence the suppressed warning. */
const TimeAgo = ({ date }: { date: string | Date }) => (
  <time dateTime={new Date(date).toISOString()} suppressHydrationWarning className="whitespace-nowrap">
    {formatTimeToNow(new Date(date))}
  </time>
);

export default TimeAgo;
