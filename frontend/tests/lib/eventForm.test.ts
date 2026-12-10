import type { EventFormValues } from '@/lib/eventForm';
import {
  toFormValues,
  validateEventEdit,
  validateNewEvent,
  validateSeatsToAdd,
} from '@/lib/eventForm';
import { makeEvent } from '../helpers/fixtures';

const VALID: EventFormValues = {
  code: ' rock-1 ',
  name: '  Rock Night ',
  venue: ' City Arena ',
  category: 'CONCERT',
  dateTime: '2027-03-13T19:30',
  ticketPrice: '49.99',
  seatsAvailable: '120',
};

function errorsOf(overrides: Partial<EventFormValues>) {
  const result = validateNewEvent({ ...VALID, ...overrides });
  return result.ok ? {} : result.errors;
}

describe('validateNewEvent', () => {
  it('turns valid text into the request: trimmed text, an exact instant, numbers', () => {
    expect(validateNewEvent(VALID)).toEqual({
      ok: true,
      data: {
        code: 'rock-1',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'CONCERT',
        // 19:30 on the pinned Asia/Kolkata clock
        dateTime: '2027-03-13T14:00:00.000Z',
        ticketPrice: 49.99,
        seatsAvailable: 120,
      },
    });
  });

  it.each(['code', 'name', 'venue'] as const)('requires %s, even if it is only spaces', (field) => {
    expect(errorsOf({ [field]: '   ' })[field]).toMatch(/is required/);
  });

  it('requires a category', () => {
    expect(errorsOf({ category: '' }).category).toBe('Choose a category');
  });

  it('requires a date and time that exist', () => {
    expect(errorsOf({ dateTime: '' }).dateTime).toBe('Date and time are required');
    expect(errorsOf({ dateTime: 'not a date' }).dateTime).toBe('Enter a valid date and time');
  });

  it('requires a price greater than 0 with at most 2 decimals', () => {
    expect(errorsOf({ ticketPrice: '' }).ticketPrice).toBe('Price is required');
    expect(errorsOf({ ticketPrice: 'free' }).ticketPrice).toBe('Price must be a number');
    expect(errorsOf({ ticketPrice: '0' }).ticketPrice).toBe('Price must be greater than 0');
    expect(errorsOf({ ticketPrice: '0.00' }).ticketPrice).toBe('Price must be greater than 0');
    expect(errorsOf({ ticketPrice: '-5' }).ticketPrice).toBe('Price must be greater than 0');
    expect(errorsOf({ ticketPrice: '10.999' }).ticketPrice).toBe(
      'Price can have at most 2 decimal places',
    );
    expect(errorsOf({ ticketPrice: '100000000' }).ticketPrice).toBe(
      'Price must be at most 99999999.99',
    );
  });

  it('accepts whole-rupee, one-decimal and two-decimal prices', () => {
    for (const price of ['10', '10.5', '10.50', ' 0.07 ']) {
      expect(errorsOf({ ticketPrice: price }).ticketPrice).toBeUndefined();
    }
  });

  it('requires seats to be a whole number of 0 or more, no larger than the column allows', () => {
    expect(errorsOf({ seatsAvailable: '' }).seatsAvailable).toBe('Seats are required');
    expect(errorsOf({ seatsAvailable: '1.5' }).seatsAvailable).toBe('Seats must be a whole number');
    expect(errorsOf({ seatsAvailable: 'many' }).seatsAvailable).toBe(
      'Seats must be a whole number',
    );
    expect(errorsOf({ seatsAvailable: '-1' }).seatsAvailable).toBe('Seats must be 0 or more');
    expect(errorsOf({ seatsAvailable: '2147483648' }).seatsAvailable).toBe(
      'Seats must be at most 2147483647',
    );
  });

  it('allows zero seats', () => {
    expect(errorsOf({ seatsAvailable: '0' }).seatsAvailable).toBeUndefined();
  });

  it('reports every problem at once', () => {
    const errors = errorsOf({ code: '', ticketPrice: '0', seatsAvailable: '-2' });
    expect(Object.keys(errors).sort()).toEqual(['code', 'seatsAvailable', 'ticketPrice']);
  });
});

describe('toFormValues', () => {
  it('fills the form from an event, with the start time on the local clock', () => {
    const event = makeEvent({
      code: 'ROCK-1',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'SPORTS',
      dateTime: '2027-03-13T14:00:00.000Z',
      ticketPrice: '49.90',
      seatsAvailable: 12,
    });
    expect(toFormValues(event)).toEqual({
      code: 'ROCK-1',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'SPORTS',
      dateTime: '2027-03-13T19:30',
      ticketPrice: '49.90',
      seatsAvailable: '12',
    });
  });
});

describe('validateEventEdit', () => {
  const original = makeEvent({
    code: 'ROCK-1',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'CONCERT',
    dateTime: '2027-03-13T14:00:00.000Z',
    ticketPrice: '49.99',
    seatsAvailable: 12,
  });

  it('sends only what changed, and never the seats', () => {
    const values = { ...toFormValues(original), name: 'Rock Night II', ticketPrice: '59' };
    expect(validateEventEdit(values, original)).toEqual({
      ok: true,
      data: { name: 'Rock Night II', ticketPrice: 59 },
    });
  });

  it('does not count untouched values, a re-cased code or stray spaces as changes', () => {
    const values = { ...toFormValues(original), code: ' rock-1 ', venue: ' City Arena ' };
    expect(validateEventEdit(values, original)).toEqual({
      ok: false,
      errors: { form: 'Change at least one field to save' },
    });
  });

  it('sends the start time as an instant when it changed', () => {
    const values = { ...toFormValues(original), dateTime: '2027-03-14T20:00' };
    expect(validateEventEdit(values, original)).toEqual({
      ok: true,
      data: { dateTime: '2027-03-14T14:30:00.000Z' },
    });
  });

  it('keeps a start time with seconds unchanged when the person did not touch it', () => {
    const withSeconds = { ...original, dateTime: '2027-03-13T14:00:42.000Z' };
    const values = { ...toFormValues(withSeconds), name: 'Renamed' };
    expect(validateEventEdit(values, withSeconds)).toEqual({ ok: true, data: { name: 'Renamed' } });
  });

  it('applies the same rules as creating', () => {
    const values = { ...toFormValues(original), name: ' ', ticketPrice: '0' };
    const result = validateEventEdit(values, original);
    expect(result).toEqual({
      ok: false,
      errors: { name: 'Name is required', ticketPrice: 'Price must be greater than 0' },
    });
  });

  it('ignores whatever is in the seats field', () => {
    const values = { ...toFormValues(original), name: 'Renamed', seatsAvailable: 'garbage' };
    expect(validateEventEdit(values, original)).toEqual({ ok: true, data: { name: 'Renamed' } });
  });
});

describe('validateSeatsToAdd', () => {
  it('accepts a whole number of 1 or more', () => {
    expect(validateSeatsToAdd(' 25 ')).toEqual({ ok: true, seats: 25 });
    expect(validateSeatsToAdd('1')).toEqual({ ok: true, seats: 1 });
  });

  it.each([
    ['', 'Enter how many seats to add'],
    ['0', 'Add at least 1 seat'],
    ['-3', 'Add at least 1 seat'],
    ['2.5', 'Seats must be a whole number'],
    ['lots', 'Seats must be a whole number'],
    ['2147483648', 'Seats must be at most 2147483647'],
  ])('rejects %j with a message', (raw, error) => {
    expect(validateSeatsToAdd(raw)).toEqual({ ok: false, error });
  });
});
