import { BookingPanel } from '@/components/BookingPanel';
import { EventCard } from '@/components/EventCard';
import { FilterBar } from '@/components/FilterBar';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { useEventFilters } from '@/hooks/useEventFilters';
import { useEvents } from '@/hooks/useEvents';

function EventsSkeleton() {
  return (
    <ul aria-hidden="true" className="grid gap-6 lg:grid-cols-2">
      {[0, 1, 2, 3].map((n) => (
        <li key={n} className="h-44 animate-pulse rounded-xl border-2 border-ink/20 bg-card/70" />
      ))}
    </ul>
  );
}

export function EventsPage() {
  const { filters, apply, clear, isFiltered } = useEventFilters();
  const { status, events, error, isRefreshing, reload } = useEvents(filters);

  return (
    <>
      <h1 className="font-display text-4xl font-bold sm:text-5xl">Upcoming events</h1>

      <div className="mt-6">
        <FilterBar filters={filters} onApply={apply} onClear={clear} />
      </div>

      <div className="mt-8" aria-busy={status === 'loading' || isRefreshing}>
        {status === 'loading' && (
          <>
            <p role="status" className="mb-4 font-mono text-sm text-ink-soft">
              Loading events…
            </p>
            <EventsSkeleton />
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

        {status === 'success' && events?.length === 0 && (
          <p className="rounded-xl border-2 border-dashed border-ink/40 p-8 text-center text-lg text-ink-soft">
            {isFiltered ? 'No events match your filters.' : 'No upcoming events yet.'}
          </p>
        )}

        {status === 'success' && events && events.length > 0 && (
          <ul className={`grid gap-8 lg:grid-cols-2 ${isRefreshing ? 'opacity-60' : ''}`}>
            {events.map((event) => (
              <li key={event.id}>
                <EventCard event={event}>
                  <BookingPanel event={event} onBooked={reload} />
                </EventCard>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
