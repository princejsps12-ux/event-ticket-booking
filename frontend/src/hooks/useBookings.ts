import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApi } from '@/api/ApiContext';
import type { BookingDto, BookingWithEventDto } from '@/api/types';
import { messageFor } from '@/lib/errors';

interface Settled {
  /** Which request this answers, so a slow old answer can never overwrite a newer one. */
  request: object;
  bookings: BookingWithEventDto[] | null;
  error: string | null;
}

/**
 * Loads the signed-in user's bookings. While a reload is on the way the previous list stays on
 * screen, so refreshing after a failed cancel never flashes the page empty.
 */
export function useBookings() {
  const { bookings: bookingsApi } = useApi();
  const [reloads, setReloads] = useState(0);
  const [settled, setSettled] = useState<Settled | null>(null);

  const request = useMemo(() => ({ reloads }), [reloads]);

  useEffect(() => {
    let cancelled = false;
    bookingsApi.listMine().then(
      (bookings) => {
        if (!cancelled) setSettled({ request, bookings, error: null });
      },
      (error: unknown) => {
        if (!cancelled) setSettled({ request, bookings: null, error: messageFor(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [bookingsApi, request]);

  const reload = useCallback(() => setReloads((count) => count + 1), []);

  /** Applies a booking the server just returned to the list, keeping its event details. */
  const replace = useCallback((updated: BookingDto) => {
    setSettled((current) =>
      current?.bookings
        ? {
            ...current,
            bookings: current.bookings.map((booking) =>
              booking.id === updated.id ? { ...booking, ...updated } : booking,
            ),
          }
        : current,
    );
  }, []);

  const isFetching = settled?.request !== request;
  const bookings = settled?.bookings ?? null;
  const error = isFetching ? null : (settled?.error ?? null);

  return {
    status: error ? ('error' as const) : bookings ? ('success' as const) : ('loading' as const),
    bookings,
    error,
    reload,
    replace,
  };
}
