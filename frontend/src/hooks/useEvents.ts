import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApi } from '@/api/ApiContext';
import type { EventFilters } from '@/api/eventsApi';
import type { EventDto } from '@/api/types';
import { messageFor } from '@/lib/errors';

/** One shared object for "no filters": useEvents treats a new filters object as a new request. */
export const NO_FILTERS: Partial<EventFilters> = {};

interface Settled {
  /** Which request this answers, so a slow old answer can never overwrite a newer one. */
  request: object;
  events: EventDto[] | null;
  error: string | null;
}

/**
 * Loads the events for a set of filters. While new results are on the way the previous ones stay
 * on screen (`isRefreshing`), so typing in a filter never flashes the page empty. `filters` must
 * be a stable object (memoised), because a new object means a new request.
 */
export function useEvents(filters: Partial<EventFilters>) {
  const { events: eventsApi } = useApi();
  const [reloads, setReloads] = useState(0);
  const [settled, setSettled] = useState<Settled | null>(null);

  const request = useMemo(() => ({ filters, reloads }), [filters, reloads]);

  useEffect(() => {
    let cancelled = false;
    eventsApi.search(request.filters).then(
      (events) => {
        if (!cancelled) setSettled({ request, events, error: null });
      },
      (error: unknown) => {
        if (!cancelled) setSettled({ request, events: null, error: messageFor(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [eventsApi, request]);

  const reload = useCallback(() => setReloads((count) => count + 1), []);

  const isFetching = settled?.request !== request;
  const events = settled?.events ?? null;
  const error = isFetching ? null : (settled?.error ?? null);

  return {
    status: error ? ('error' as const) : events ? ('success' as const) : ('loading' as const),
    events,
    error,
    isRefreshing: isFetching && events !== null,
    reload,
  };
}
