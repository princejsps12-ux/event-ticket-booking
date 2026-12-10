import { useRef, useState, type FormEvent } from 'react';
import { useApi } from '@/api/ApiContext';
import type { EventDto } from '@/api/types';
import { useAction } from '@/hooks/useAction';
import { useFocusFirstInvalid } from '@/hooks/useFocusFirstInvalid';
import { validateSeatsToAdd } from '@/lib/eventForm';
import { Button } from './ui/Button';
import { Notice } from './ui/Notice';
import { TextField } from './ui/TextField';

interface AddSeatsFormProps {
  event: EventDto;
  /** Called after seats were added, so the list can show the new count. */
  onAdded: () => void;
}

/** Seats go up only here (editing an event never touches them), and only by whole numbers. */
export function AddSeatsForm({ event, onAdded }: AddSeatsFormProps) {
  const { events } = useApi();
  const formRef = useRef<HTMLFormElement>(null);
  const [raw, setRaw] = useState('');
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [added, setAdded] = useState<string | null>(null);
  useFocusFirstInvalid(formRef, fieldError ? { seats: fieldError } : {});

  const addAction = useAction(async (seats: number) => {
    await events.addSeats(event.id, seats);
    setRaw('');
    setAdded(seats === 1 ? 'Added 1 seat' : `Added ${seats} seats`);
    onAdded();
  });

  function onSubmit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    setAdded(null);
    const result = validateSeatsToAdd(raw);
    if (!result.ok) {
      setFieldError(result.error);
      return;
    }
    setFieldError(undefined);
    void addAction.run(result.seats);
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
      {addAction.error && <Notice tone="error">{addAction.error}</Notice>}
      {added && <Notice tone="info">{added}</Notice>}
      <TextField
        label="Seats to add"
        inputMode="numeric"
        value={raw}
        error={fieldError}
        onChange={(changeEvent) => {
          setRaw(changeEvent.target.value);
          setAdded(null);
        }}
      />
      <Button type="submit" variant="secondary" disabled={addAction.pending}>
        {addAction.pending ? 'Adding…' : 'Add seats'}
      </Button>
    </form>
  );
}
