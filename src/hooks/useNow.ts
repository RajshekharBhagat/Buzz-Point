import { useEffect, useState } from "react";

/**
 * The current time, refreshed every minute, so ages and heat stay true on an open page.
 * Pages drawn on the server pass its time, so both sides draw the same thing first.
 */
export function useNow(first?: number) {
  const [now, setNow] = useState(first ?? Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
