import { ago } from "@/lib/hive/words";

/** The server and the browser may render a moment apart, hence the suppressed warning. */
const TimeAgo = ({ date }: { date: string | Date }) => (
  <time dateTime={new Date(date).toISOString()} suppressHydrationWarning className="whitespace-nowrap">
    {ago(new Date(date).getTime(), Date.now())}
  </time>
);

export default TimeAgo;
