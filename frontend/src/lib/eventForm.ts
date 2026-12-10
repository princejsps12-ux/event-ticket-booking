import type { EventCategory, EventDto, EventInput, EventUpdate } from '@/api/types';

/** What the form edits: plain strings, exactly as typed. */
export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: EventCategory | '';
  /** From <input type="datetime-local">: local time, "YYYY-MM-DDTHH:mm". */
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

export type EventFormErrors = Partial<Record<keyof EventFormValues | 'form', string>>;

export type FormResult<T> = { ok: true; data: T } | { ok: false; errors: EventFormErrors };

export const EMPTY_EVENT_FORM: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: '',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

/** Stub: behaviour comes after the failing tests. */
export function toFormValues(_event: EventDto): EventFormValues {
  return EMPTY_EVENT_FORM;
}

/** Stub: behaviour comes after the failing tests. */
export function validateNewEvent(_values: EventFormValues): FormResult<EventInput> {
  return { ok: false, errors: {} };
}

/** Stub: behaviour comes after the failing tests. */
export function validateEventEdit(
  _values: EventFormValues,
  _original: EventDto,
): FormResult<EventUpdate> {
  return { ok: false, errors: {} };
}

/** Stub: behaviour comes after the failing tests. */
export function validateSeatsToAdd(
  _raw: string,
): { ok: true; seats: number } | { ok: false; error: string } {
  return { ok: false, error: '' };
}
