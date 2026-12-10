import { useEffect, useState } from 'react';

/**
 * The current time, refreshed every `intervalMs`. An event can start while its page is open, so
 * "is it still bookable?" must be re-asked now and then rather than decided once at load.
 */
export function useNow(intervalMs: number): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
