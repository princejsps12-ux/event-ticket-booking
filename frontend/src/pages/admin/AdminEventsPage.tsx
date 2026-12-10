import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useApi } from '@/api/ApiContext';
import type { EventDto } from '@/api/types';
import { AddSeatsForm } from '@/components/AddSeatsForm';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EventCard } from '@/components/EventCard';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { Notice } from '@/components/ui/Notice';
import { useAction } from '@/hooks/useAction';
import { NO_FILTERS, useEvents } from '@/hooks/useEvents';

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
  const { events: eventsApi } = useApi();

  // A page that just did something (created an event) hands over a message to show once.
  const handedOver = (useLocation().state as { notice?: string } | null)?.notice;
  const [doneHere, setDoneHere] = useState<string | null>(null);
  const notice = doneHere ?? handedOver;

  const [toDelete, setToDelete] = useState<EventDto | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const deletedId = useRef<string | null>(null);

  const deleteAction = useAction(async () => {
    if (!toDelete) return;
    await eventsApi.remove(toDelete.id);
    deletedId.current = toDelete.id;
    setDoneHere(`Deleted “${toDelete.name}”`);
    setToDelete(null);
    reload();
  });

  // The Delete button leaves with its card, so once the refreshed list no longer has the event
  // focus goes to the page heading instead of falling back to the top of the document.
  useEffect(() => {
    if (deletedId.current && events && !events.some((event) => event.id === deletedId.current)) {
      deletedId.current = null;
      headingRef.current?.focus();
    }
  }, [events]);

  function askToDelete(event: EventDto) {
    deleteAction.reset();
    setDoneHere(null);
    setToDelete(event);
  }

  function dismissDelete() {
    deleteAction.reset();
    setToDelete(null);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-4xl font-bold outline-offset-4 sm:text-5xl"
        >
          Manage events
        </h1>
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
                  <div className="flex flex-wrap gap-2">
                    <LinkButton variant="secondary" to={`/admin/events/${event.id}/edit`}>
                      Edit
                    </LinkButton>
                    <Button variant="secondary" onClick={() => askToDelete(event)}>
                      Delete
                    </Button>
                  </div>
                  <AddSeatsForm event={event} onAdded={reload} />
                </EventCard>
              </li>
            ))}
          </ul>
        )}
      </div>

      {toDelete && (
        <ConfirmDialog
          title="Delete this event?"
          confirmLabel="Yes, delete it"
          closeLabel="Keep event"
          pending={deleteAction.pending}
          error={deleteAction.error}
          onConfirm={() => void deleteAction.run()}
          onClose={dismissDelete}
        >
          {`“${toDelete.name}” will be removed for good. An event that has bookings, cancelled ones included, cannot be deleted.`}
        </ConfirmDialog>
      )}
    </>
  );
}
