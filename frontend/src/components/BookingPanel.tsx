import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '@/api/ApiContext';
import type { BookingDto, EventDto } from '@/api/types';
import { useAction } from '@/hooks/useAction';
import { useNow } from '@/hooks/useNow';
import { clampTickets, getBookingState, MAX_TICKETS_PER_BOOKING } from '@/lib/bookingRules';
import { formatRupees, multiplyPrice } from '@/lib/money';
import { Button } from './ui/Button';
import { Notice } from './ui/Notice';

type Phase = 'idle' | 'open' | 'done';

const CLOCK_REFRESH_MS = 30_000;

interface BookingPanelProps {
  event: EventDto;
  /** Called after every booking attempt, win or lose, so the seat counts can be re-read. */
  onBooked: () => void;
}

/**
 * The booking area of an event card: Book -> choose tickets (live total) -> confirm -> stamped.
 * What is allowed comes from getBookingState; the panel only draws it and calls the API.
 */
export function BookingPanel({ event, onBooked }: BookingPanelProps) {
  const { bookings } = useApi();
  const now = useNow(CLOCK_REFRESH_MS);
  const state = getBookingState(event, now);

  const [phase, setPhase] = useState<Phase>('idle');
  const [raw, setRaw] = useState('1');
  const [booking, setBooking] = useState<BookingDto | null>(null);

  // The count is derived from what was typed and clamped to the seats left *now*, so when the
  // seats shrink under an open stepper the count follows without any extra bookkeeping.
  const max = state.canBook ? state.maxTickets : 1;
  const tickets = raw === '' ? 1 : clampTickets(Number.parseInt(raw, 10), max);

  const bookAction = useAction(async () => {
    try {
      setBooking(await bookings.book(event.id, tickets));
      setPhase('done');
    } finally {
      onBooked();
    }
  });

  const reasonId = useId();
  const bookButtonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const stampRef = useRef<HTMLDivElement>(null);
  const hasBeenOpen = useRef(false);

  // Keep keyboard focus where the user is working as the panel changes shape.
  useEffect(() => {
    if (phase === 'open') {
      inputRef.current?.focus();
      hasBeenOpen.current = true;
    } else if (phase === 'idle' && hasBeenOpen.current) {
      bookButtonRef.current?.focus();
      hasBeenOpen.current = false;
    } else if (phase === 'done') {
      stampRef.current?.focus();
    }
  }, [phase]);

  function open() {
    setRaw('1');
    bookAction.reset();
    setPhase('open');
  }

  function cancel() {
    bookAction.reset();
    setPhase('idle');
  }

  function onTicketsChange(value: string) {
    const typed = Number.parseInt(value, 10);
    if (value === '') setRaw('');
    else if (!Number.isNaN(typed)) setRaw(String(clampTickets(typed, max)));
  }

  if (phase === 'done' && booking) {
    return (
      <div
        ref={stampRef}
        role="group"
        aria-label="Booking confirmed"
        tabIndex={-1}
        className="flex flex-col items-start gap-3 outline-offset-4"
      >
        <p className="rotate-[-6deg] animate-stamp rounded-md border-[3px] border-vermilion-ink px-3 py-1 font-mono text-xl font-bold tracking-widest text-vermilion-ink">
          {`ADMIT ${booking.tickets}`}
        </p>
        <p className="text-sm text-ink-soft">
          Total{' '}
          <span className="font-mono font-medium text-ink">{formatRupees(booking.totalPrice)}</span>
        </p>
        <Link to="/bookings" className="text-sm font-bold text-ink underline underline-offset-4">
          View my bookings
        </Link>
      </div>
    );
  }

  if (!state.canBook) {
    return (
      <div className="flex flex-col gap-2">
        {bookAction.error && <Notice tone="error">{bookAction.error}</Notice>}
        <Button disabled aria-describedby={reasonId}>
          Book tickets
        </Button>
        <p
          id={reasonId}
          className="font-mono text-xs font-medium tracking-widest text-ink-soft uppercase"
        >
          {state.reason}
        </p>
      </div>
    );
  }

  if (phase === 'idle') {
    return (
      <Button ref={bookButtonRef} onClick={open}>
        Book tickets
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(submitEvent) => {
        submitEvent.preventDefault();
        void bookAction.run();
      }}
    >
      {bookAction.error && <Notice tone="error">{bookAction.error}</Notice>}

      <div role="group" aria-label="Ticket count" className="flex items-center gap-2">
        <Button
          variant="secondary"
          aria-label="Remove one ticket"
          disabled={tickets <= 1 || bookAction.pending}
          onClick={() => setRaw(String(tickets - 1))}
          className="min-w-11 px-0"
        >
          −
        </Button>
        <input
          ref={inputRef}
          type="number"
          aria-label="Tickets"
          min={1}
          max={max}
          inputMode="numeric"
          value={raw === '' ? '' : tickets}
          disabled={bookAction.pending}
          onChange={(changeEvent) => onTicketsChange(changeEvent.target.value)}
          onBlur={() => setRaw(String(tickets))}
          className="min-h-11 w-16 rounded-md border-2 border-ink/70 bg-card text-center font-mono text-lg font-medium [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <Button
          variant="secondary"
          aria-label="Add one ticket"
          disabled={tickets >= max || bookAction.pending}
          onClick={() => setRaw(String(tickets + 1))}
          className="min-w-11 px-0"
        >
          +
        </Button>
      </div>

      {state.cappedByPolicy && (
        <p className="text-xs text-ink-soft">{`Max ${MAX_TICKETS_PER_BOOKING} per booking`}</p>
      )}

      <p role="status" className="text-sm text-ink-soft">
        Total{' '}
        <span className="font-mono text-base font-medium text-ink">
          {formatRupees(multiplyPrice(event.ticketPrice, tickets))}
        </span>
      </p>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={bookAction.pending}>
          {bookAction.pending ? 'Booking…' : 'Confirm booking'}
        </Button>
        <Button variant="ghost" onClick={cancel} disabled={bookAction.pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
