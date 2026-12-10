import { useLocation } from 'react-router-dom';
import { EventCard } from '@/components/EventCard';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { Notice } from '@/components/ui/Notice';
import { useEvents } from '@/hooks/useEvents';

// One shared object: useEvents treats a new filters object as a new request.
const NO_FILTERS = {};

function EventsSkeleton() {
  return (
    <ul aria-hidden="true" className="grid gap-6 lg:grid-cols-2">
      {[0, 1].map((n) => (
        <li key={n} className="h-44 animate-pulse rounded-xl border-2 border-ink/20 bg-card/70" />
      ))}
    </ul>
  );
}

export function AdminEventsPage() {
  const { status, events, error, isRefreshing, reload } = useEvents(NO_FILTERS);
  // A page that just did something (created an event) hands over a message to show once.
  const notice = (useLocation().state as { notice?: string } | null)?.notice;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">Manage events</h1>
        <LinkButton to="/admin/events/new">Create event</LinkButton>
      </div>

      {notice && (
        <div className="mt-6">
          <Notice tone="info">{notice}</Notice>
        </div>
      )}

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
          <div className="flex flex-col items-center gap-4 rounded-xl border-2 border-dashed border-ink/40 p-8 text-center">
            <p className="text-lg text-ink-soft">No upcoming events yet</p>
            <LinkButton to="/admin/events/new">Create event</LinkButton>
          </div>
        )}

        {status === 'success' && events && events.length > 0 && (
          <ul className={`grid gap-8 lg:grid-cols-2 ${isRefreshing ? 'opacity-60' : ''}`}>
            {events.map((event) => (
              <li key={event.id}>
                <EventCard event={event}>
                  <p className="font-mono text-xs tracking-widest text-ink-soft uppercase">
                    {event.code}
                  </p>
                  <LinkButton variant="secondary" to={`/admin/events/${event.id}/edit`}>
                    Edit
                  </LinkButton>
                </EventCard>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
