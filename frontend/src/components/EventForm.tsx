import { useRef, useState, type FormEvent } from 'react';
import { EVENT_CATEGORIES } from '@/api/types';
import { useAction } from '@/hooks/useAction';
import { useFocusFirstInvalid } from '@/hooks/useFocusFirstInvalid';
import { CATEGORY_STYLES } from '@/lib/categories';
import type { EventFormErrors, EventFormValues, FormResult } from '@/lib/eventForm';
import { Button } from './ui/Button';
import { Notice } from './ui/Notice';
import { SelectField } from './ui/SelectField';
import { TextField } from './ui/TextField';

interface EventFormProps<T> {
  initialValues: EventFormValues;
  /** Seats are chosen when an event is created; afterwards they change only through add-seats. */
  showSeats: boolean;
  validate: (values: EventFormValues) => FormResult<T>;
  /** Throw to show a failure above the form (a server error, say); the typed values stay. */
  onSubmit: (data: T) => Promise<void>;
  submitLabel: string;
  pendingLabel: string;
}

/** The event fields shared by creating and editing: what is checked and what is sent differ. */
export function EventForm<T>({
  initialValues,
  showSeats,
  validate,
  onSubmit,
  submitLabel,
  pendingLabel,
}: EventFormProps<T>) {
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<EventFormErrors>({});
  useFocusFirstInvalid(formRef, errors);

  const submit = useAction(onSubmit);

  const set = <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validate(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    void submit.run(result.data);
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="flex max-w-2xl flex-col gap-5 rounded-xl border-2 border-ink bg-card p-5 shadow-[5px_5px_0_0_var(--color-ink)] sm:p-6"
    >
      {errors.form && <Notice tone="error">{errors.form}</Notice>}
      {submit.error && <Notice tone="error">{submit.error}</Notice>}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Code"
          value={values.code}
          error={errors.code}
          onChange={(e) => set('code', e.target.value)}
        />
        <TextField
          label="Name"
          value={values.name}
          error={errors.name}
          onChange={(e) => set('name', e.target.value)}
        />
        <TextField
          label="Venue"
          value={values.venue}
          error={errors.venue}
          onChange={(e) => set('venue', e.target.value)}
        />
        <SelectField
          label="Category"
          value={values.category}
          error={errors.category}
          onChange={(e) => set('category', e.target.value as EventFormValues['category'])}
        >
          <option value="">Choose a category</option>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {CATEGORY_STYLES[category].label}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Date and time"
          type="datetime-local"
          value={values.dateTime}
          error={errors.dateTime}
          onChange={(e) => set('dateTime', e.target.value)}
        />
        <TextField
          label="Ticket price (₹)"
          inputMode="decimal"
          value={values.ticketPrice}
          error={errors.ticketPrice}
          onChange={(e) => set('ticketPrice', e.target.value)}
        />
        {showSeats && (
          <TextField
            label="Seats"
            inputMode="numeric"
            value={values.seatsAvailable}
            error={errors.seatsAvailable}
            onChange={(e) => set('seatsAvailable', e.target.value)}
          />
        )}
      </div>

      <div>
        <Button type="submit" disabled={submit.pending}>
          {submit.pending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
