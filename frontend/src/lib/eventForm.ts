import type { EventCategory, EventDto, EventInput, EventUpdate } from '@/api/types';
import { EVENT_CATEGORIES } from '@/api/types';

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

// The same limits as the backend (its columns: Decimal(10,2) and a 32-bit integer).
const MAX_TICKET_PRICE = 99_999_999.99;
const MAX_SEATS = 2_147_483_647;

const NUMBER = /^-?\d+(\.\d+)?$/;
const AT_MOST_TWO_DECIMALS = /^\d+(\.\d{1,2})?$/;
const WHOLE_NUMBER = /^-?\d+$/;
const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** An ISO instant as the local "YYYY-MM-DDTHH:mm" a datetime-local input understands. */
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function toFormValues(event: EventDto): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toLocalInput(event.dateTime),
    ticketPrice: event.ticketPrice,
    seatsAvailable: String(event.seatsAvailable),
  };
}

function requiredText(value: string, label: string): string | undefined {
  return value.trim() ? undefined : `${label} is required`;
}

function priceError(raw: string): string | undefined {
  const text = raw.trim();
  if (!text) return 'Price is required';
  if (!NUMBER.test(text)) return 'Price must be a number';
  const price = Number(text);
  if (price <= 0) return 'Price must be greater than 0';
  if (!AT_MOST_TWO_DECIMALS.test(text)) return 'Price can have at most 2 decimal places';
  if (price > MAX_TICKET_PRICE) return `Price must be at most ${MAX_TICKET_PRICE}`;
  return undefined;
}

function seatsError(raw: string): string | undefined {
  const text = raw.trim();
  if (!text) return 'Seats are required';
  if (!WHOLE_NUMBER.test(text)) return 'Seats must be a whole number';
  const seats = Number(text);
  if (seats < 0) return 'Seats must be 0 or more';
  if (seats > MAX_SEATS) return `Seats must be at most ${MAX_SEATS}`;
  return undefined;
}

function dateTimeError(raw: string): string | undefined {
  if (!raw) return 'Date and time are required';
  if (!LOCAL_DATE_TIME.test(raw) || Number.isNaN(new Date(raw).getTime())) {
    return 'Enter a valid date and time';
  }
  return undefined;
}

function fieldErrors(values: EventFormValues, withSeats: boolean): EventFormErrors {
  const found: EventFormErrors = {
    code: requiredText(values.code, 'Code'),
    name: requiredText(values.name, 'Name'),
    venue: requiredText(values.venue, 'Venue'),
    category: EVENT_CATEGORIES.some((category) => category === values.category)
      ? undefined
      : 'Choose a category',
    dateTime: dateTimeError(values.dateTime),
    ticketPrice: priceError(values.ticketPrice),
    seatsAvailable: withSeats ? seatsError(values.seatsAvailable) : undefined,
  };
  return Object.fromEntries(Object.entries(found).filter(([, message]) => message !== undefined));
}

/** Only called once the checks above have passed, so every cast is backed by a validation. */
function toRequest(values: EventFormValues): Omit<EventInput, 'seatsAvailable'> {
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category as EventCategory,
    dateTime: new Date(values.dateTime).toISOString(),
    ticketPrice: Number(values.ticketPrice.trim()),
  };
}

export function validateNewEvent(values: EventFormValues): FormResult<EventInput> {
  const errors = fieldErrors(values, true);
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: { ...toRequest(values), seatsAvailable: Number(values.seatsAvailable.trim()) },
  };
}

/**
 * The request for an edit holds only what the person changed (a partial update), compared with
 * what the form was filled with so an untouched field is never "changed" by rounding: a start
 * time with seconds, a code typed in another case, stray spaces. Seats are not part of editing.
 */
export function validateEventEdit(
  values: EventFormValues,
  original: EventDto,
): FormResult<EventUpdate> {
  const errors = fieldErrors(values, false);
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const before = toFormValues(original);
  const request = toRequest(values);
  const changes: EventUpdate = {};
  if (request.code.toUpperCase() !== before.code.toUpperCase()) changes.code = request.code;
  if (request.name !== before.name.trim()) changes.name = request.name;
  if (request.venue !== before.venue.trim()) changes.venue = request.venue;
  if (request.category !== before.category) changes.category = request.category;
  if (values.dateTime !== before.dateTime) changes.dateTime = request.dateTime;
  if (request.ticketPrice !== Number(before.ticketPrice)) changes.ticketPrice = request.ticketPrice;

  if (Object.keys(changes).length === 0) {
    return { ok: false, errors: { form: 'Change at least one field to save' } };
  }
  return { ok: true, data: changes };
}

export function validateSeatsToAdd(
  raw: string,
): { ok: true; seats: number } | { ok: false; error: string } {
  const text = raw.trim();
  if (!text) return { ok: false, error: 'Enter how many seats to add' };
  if (!WHOLE_NUMBER.test(text)) return { ok: false, error: 'Seats must be a whole number' };
  const seats = Number(text);
  if (seats < 1) return { ok: false, error: 'Add at least 1 seat' };
  if (seats > MAX_SEATS) return { ok: false, error: `Seats must be at most ${MAX_SEATS}` };
  return { ok: true, seats };
}
