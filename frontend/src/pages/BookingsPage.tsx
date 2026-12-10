import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '@/api/ApiContext';
import { ApiError } from '@/api/ApiError';
import type { BookingWithEventDto } from '@/api/types';
import { BookingTicket } from '@/components/BookingTicket';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { useAction } from '@/hooks/useAction';
import { useBookings } from '@/hooks/useBookings';
import { useNow } from '@/hooks/useNow';
import { getCancelState } from '@/lib/bookingRules';

const CLOCK_REFRESH_MS = 30_000;

function BookingsSkeleton() {
  return (
    <ul aria-hidden="true" className="grid gap-6">
      {[0, 1, 2].map((n) => (
        <li key={n} className="h-40 animate-pulse rounded-xl border-2 border-ink/20 bg-card/70" />
      ))}
    </ul>
  );
}

export function BookingsPage() {
  const { bookings: bookingsApi } = useApi();
  const { status, bookings, error, reload, replace } = useBookings();
  const now = useNow(CLOCK_REFRESH_MS);

  const [target, setTarget] = useState<BookingWithEventDto | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  // A 409 means the booking can no longer be cancelled (already cancelled, event started).
  const [refused, setRefused] = useState(false);

  const cancelAction = useAction(async () => {
    if (!target) return;
    try {
      replace(await bookingsApi.cancel(target.id));
      setFocusedId(target.id);
      setTarget(null);
    } catch (failure) {
      // The list may be stale (already cancelled elsewhere, event started): read it again.
      reload();
      setRefused(failure instanceof ApiError && failure.status === 409);
      throw failure;
    }
  });

  function ask(booking: BookingWithEventDto) {
    cancelAction.reset();
    setRefused(false);
    setFocusedId(null);
    setTarget(booking);
  }

  function dismiss() {
    cancelAction.reset();
    setTarget(null);
  }

  return (
    <>
      <h1 className="font-display text-4xl font-bold sm:text-5xl">My bookings</h1>

      <div className="mt-8" aria-busy={status === 'loading'}>
        {status === 'loading' && (
          <>
            <p role="status" className="mb-4 font-mono text-sm text-ink-soft">
              Loading your bookings…
            </p>
            <BookingsSkeleton />
          </>
        )}

        {status === 'error' && (
          <div className="flex flex-col items-start gap-4">
            <Notice tone="error">{error}</Notice>
            <Button variant="secondary" onClick={reload}>
              Try again
            </Button>
          </div>
        )}

        {status === 'success' && bookings?.length === 0 && (
          <div className="flex flex-col items-center gap-4 rounded-xl border-2 border-dashed border-ink/40 p-8 text-center">
            <p className="text-lg text-ink-soft">No bookings yet</p>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-md bg-vermilion px-5 py-2 font-bold text-white shadow-[3px_3px_0_0_var(--color-ink)] hover:bg-vermilion-ink"
            >
              Browse events
            </Link>
          </div>
        )}

        {status === 'success' && bookings && bookings.length > 0 && (
          <ul className="grid gap-8">
            {bookings.map((booking) => {
              const cancel = getCancelState(booking, now);
              return (
                <li key={booking.id}>
                  <BookingTicket
                    booking={booking}
                    focused={focusedId === booking.id}
                    action={
                      cancel.canCancel ? (
                        <Button variant="secondary" onClick={() => ask(booking)}>
                          Cancel booking
                        </Button>
                      ) : (
                        <p className="font-mono text-sm font-bold tracking-widest text-ink uppercase">
                          {cancel.reason}
                        </p>
                      )
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {target && (
        <ConfirmDialog
          title="Cancel your booking?"
          confirmLabel="Yes, cancel it"
          closeLabel="Keep booking"
          pending={cancelAction.pending}
          error={cancelAction.error}
          hideConfirm={refused}
          onConfirm={() => void cancelAction.run()}
          onClose={dismiss}
        >
          {`${target.tickets === 1 ? '1 ticket' : `${target.tickets} tickets`} for ${target.event.name} will be cancelled and the seats go back on sale.`}
        </ConfirmDialog>
      )}
    </>
  );
}
