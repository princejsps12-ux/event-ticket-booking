import { useNavigate, useParams } from 'react-router-dom';
import { useApi } from '@/api/ApiContext';
import { EventForm } from '@/components/EventForm';
import { Button } from '@/components/ui/Button';
import { LinkButton } from '@/components/ui/LinkButton';
import { Notice } from '@/components/ui/Notice';
import { NO_FILTERS, useEvents } from '@/hooks/useEvents';
import { toFormValues, validateEventEdit } from '@/lib/eventForm';

export function EditEventPage() {
  const { id } = useParams();
  const { events: eventsApi } = useApi();
  const navigate = useNavigate();
  // The API has no "get one event"; the upcoming list is what an admin can edit anyway.
  const { status, events, error, reload } = useEvents(NO_FILTERS);
  const event = events?.find((candidate) => candidate.id === id);

  return (
    <>
      <div className="mb-6">
        <LinkButton variant="secondary" to="/admin">
          Back to events
        </LinkButton>
      </div>

      {status === 'loading' && (
        <p role="status" className="font-mono text-sm text-ink-soft">
          Loading event…
        </p>
      )}

      {status === 'error' && (
        <div className="flex flex-col items-start gap-4">
          <Notice tone="error">{error}</Notice>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </div>
      )}

      {status === 'success' && !event && (
        <p className="rounded-xl border-2 border-dashed border-ink/40 p-8 text-center text-lg text-ink-soft">
          Event not found
        </p>
      )}

      {status === 'success' && event && (
        <>
          <h1 className="mb-6 font-display text-4xl font-bold sm:text-5xl">Edit event</h1>
          <EventForm
            initialValues={toFormValues(event)}
            showSeats={false}
            validate={(values) => validateEventEdit(values, event)}
            submitLabel="Save changes"
            pendingLabel="Saving…"
            onSubmit={async (changes) => {
              const saved = await eventsApi.update(event.id, changes);
              navigate('/admin', { state: { notice: `Saved “${saved.name}”` } });
            }}
          />
        </>
      )}
    </>
  );
}
