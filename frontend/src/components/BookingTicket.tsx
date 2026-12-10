import { useEffect, useRef, type ReactNode } from 'react';
import type { BookingWithEventDto } from '@/api/types';
import { formatEventDateTime } from '@/lib/dateTime';
import { formatRupees } from '@/lib/money';

/** Same tear-off notches as the event ticket, so the two pages feel like one box office. */
function Notch({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute size-6 rounded-full border-2 border-ink bg-paper ${className}`}
    />
  );
}

interface BookingTicketProps {
  booking: BookingWithEventDto;
  /** Takes keyboard focus when it turns true, e.g. after the button that had it disappeared. */
  focused?: boolean;
  /** Either the Cancel button or the reason there is none. */
  action: ReactNode;
}

/** A booking as a ticket: the event on the left, the stub (when, how many, how much) on the right. */
export function BookingTicket({ booking, focused = false, action }: BookingTicketProps) {
  const ref = useRef<HTMLElement>(null);
  const cancelled = booking.status === 'CANCELLED';

  useEffect(() => {
    if (focused) ref.current?.focus();
  }, [focused]);

  return (
    <article
      ref={ref}
      tabIndex={-1}
      className={`relative flex h-full flex-col rounded-xl border-2 border-ink shadow-[5px_5px_0_0_var(--color-ink)] outline-offset-4 sm:flex-row ${cancelled ? 'bg-paper-deep' : 'bg-card'}`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-2.5 rounded-l-[9px] ${cancelled ? 'bg-ink/30' : 'bg-sports'}`}
      />

      <div className="flex flex-1 flex-col gap-3 p-5 pl-8">
        <p
          className={`w-fit rounded-full px-3 py-1 font-mono text-xs font-bold tracking-[0.2em] uppercase ${cancelled ? 'bg-ink/15 text-ink' : 'bg-sports text-white'}`}
        >
          {cancelled ? 'Cancelled' : 'Confirmed'}
        </p>
        <h2
          className={`font-display text-2xl leading-tight font-bold text-balance ${cancelled ? 'text-ink-soft line-through decoration-2' : ''}`}
        >
          {booking.event.name}
        </h2>
        <p className="text-base text-ink-soft">{booking.event.venue}</p>
        <p className="font-mono text-sm font-medium">
          {formatEventDateTime(booking.event.dateTime)}
        </p>
      </div>

      <div className="relative flex flex-col gap-3 border-t-2 border-dashed border-ink/60 bg-[#fff1cf] p-5 sm:w-64 sm:border-t-0 sm:border-l-2">
        <Notch className="top-0 left-[-1px] -translate-x-1/2 -translate-y-1/2 [clip-path:inset(0_0_0_50%)] sm:hidden" />
        <Notch className="top-0 right-[-1px] translate-x-1/2 -translate-y-1/2 [clip-path:inset(0_50%_0_0)] sm:hidden" />
        <Notch className="top-[-2px] left-0 hidden -translate-x-1/2 -translate-y-1/2 [clip-path:inset(50%_0_0_0)] sm:block" />
        <Notch className="bottom-[-2px] left-0 hidden -translate-x-1/2 translate-y-1/2 [clip-path:inset(0_0_50%_0)] sm:block" />

        <p className="text-base font-bold">
          {booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`}
        </p>
        <p className="font-display text-3xl font-bold">{formatRupees(booking.totalPrice)}</p>
        <p className="font-mono text-xs text-ink-soft">{`Booked ${formatEventDateTime(booking.bookedAt)}`}</p>
        {action}
      </div>
    </article>
  );
}
