import { useNavigate } from 'react-router-dom';
import { useApi } from '@/api/ApiContext';
import { EventForm } from '@/components/EventForm';
import { LinkButton } from '@/components/ui/LinkButton';
import { EMPTY_EVENT_FORM, validateNewEvent } from '@/lib/eventForm';

export function CreateEventPage() {
  const { events } = useApi();
  const navigate = useNavigate();

  return (
    <>
      <div className="mb-6">
        <LinkButton variant="secondary" to="/admin">
          Back to events
        </LinkButton>
      </div>
      <h1 className="mb-6 font-display text-4xl font-bold sm:text-5xl">Create event</h1>
      <EventForm
        initialValues={EMPTY_EVENT_FORM}
        showSeats
        validate={validateNewEvent}
        submitLabel="Create event"
        pendingLabel="Creating…"
        onSubmit={async (input) => {
          const created = await events.create(input);
          navigate('/admin', { state: { notice: `Created “${created.name}”` } });
        }}
      />
    </>
  );
}
