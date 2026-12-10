import type { ReactNode } from 'react';
import type { EventDto } from '@/api/types';
import { CATEGORY_STYLES } from '@/lib/categories';
import { formatEventDateTime } from '@/lib/dateTime';
import { formatRupees } from '@/lib/money';

/** A half-circle bite out of the card's edge: the ticket's tear-off notch. */
function Notch({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute size-6 rounded-full border-2 border-ink bg-paper ${className}`}
    />
  );
}

function seatsText(seats: number): string {
  if (seats <= 0) return 'No seats left';
  return seats === 1 ? '1 seat left' : `${seats} seats left`;
}

/**
 * An event as a ticket: the body on the left, the tear-off stub (when, how much, how many left)
 * on the right, or below on a phone. `children` is the booking area inside the stub.
 */
export function EventCard({ event, children }: { event: EventDto; children?: ReactNode }) {
  const category = CATEGORY_STYLES[event.category];
  const fewLeft = event.seatsAvailable > 0 && event.seatsAvailable <= 5;

  return (
    <article className="relative flex h-full flex-col rounded-xl border-2 border-ink bg-card shadow-[5px_5px_0_0_var(--color-ink)] sm:flex-row">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-2.5 rounded-l-[9px] ${category.stripe}`}
      />

      <div className="flex flex-1 flex-col gap-3 p-5 pl-8">
        <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.2em] text-ink-soft uppercase">
          <span aria-hidden="true" className={`size-2.5 rounded-full ${category.dot}`} />
          {category.label}
        </p>
        <h2 className="font-display text-2xl leading-tight font-bold text-balance">{event.name}</h2>
        <p className="flex items-center gap-2 text-base text-ink-soft">
          <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
            <path
              d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
              fill="currentColor"
            />
          </svg>
          <span>{event.venue}</span>
        </p>
      </div>

      <div className="relative flex flex-col gap-3 border-t-2 border-dashed border-ink/60 bg-[#fff1cf] p-5 sm:w-64 sm:border-t-0 sm:border-l-2">
        {/* Phone: the tear line runs across, so the bites are on the left and right edges. */}
        <Notch className="top-0 left-[-1px] -translate-x-1/2 -translate-y-1/2 [clip-path:inset(0_0_0_50%)] sm:hidden" />
        <Notch className="top-0 right-[-1px] translate-x-1/2 -translate-y-1/2 [clip-path:inset(0_50%_0_0)] sm:hidden" />
        {/* Wider screens: the tear line runs down, so the bites are on the top and bottom edges. */}
        <Notch className="top-[-2px] left-0 hidden -translate-x-1/2 -translate-y-1/2 [clip-path:inset(50%_0_0_0)] sm:block" />
        <Notch className="bottom-[-2px] left-0 hidden -translate-x-1/2 translate-y-1/2 [clip-path:inset(0_0_50%_0)] sm:block" />

        <p className="font-mono text-sm font-medium text-ink">
          {formatEventDateTime(event.dateTime)}
        </p>
        <p className="flex items-baseline gap-2">
          <span className="font-display text-3xl font-bold">{formatRupees(event.ticketPrice)}</span>
          <span className="text-sm text-ink-soft">per ticket</span>
        </p>
        <p
          className={`w-fit rounded-full px-3 py-1 font-mono text-xs font-medium ${fewLeft ? 'bg-marigold text-ink' : 'bg-ink/10 text-ink'}`}
        >
          {seatsText(event.seatsAvailable)}
        </p>
        {children}
      </div>
    </article>
  );
}
