import { useEffect, useRef, useState } from "react";

const TICK_MS = 20_000;

/**
 * The server's time, going on by itself. `sent` is the time in the latest update, which
 * stands still while nothing happens. The largest difference seen so far had the least delay.
 */
export function useClock(sent: number) {
  const [now, setNow] = useState(sent);
  const ahead = useRef(-Infinity);

  useEffect(() => {
    ahead.current = Math.max(ahead.current, sent - Date.now());
    const tick = () => setNow(Date.now() + ahead.current);
    tick();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [sent]);

  return now;
}
