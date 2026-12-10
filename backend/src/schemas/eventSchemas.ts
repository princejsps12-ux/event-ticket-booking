import { z } from 'zod';
import { EVENT_CATEGORIES, MAX_SEATS, MAX_TICKET_PRICE } from '../domain/event';

/** Query-string text: a blank value counts as "not provided". */
const optionalText = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

const blankToUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const nonBlank = z.string().trim().min(1, 'must not be blank');

/** One canonical form, so ' con-1' and 'CON-1' can never be two different events. */
const eventCode = nonBlank.toUpperCase();

// Checked on the number's own text, not with arithmetic: 0.07 * 100 is 7.000000000000001 in
// floating point, so multiplying would wrongly reject valid prices. Exponent forms (1e-7) fail too.
const AT_MOST_TWO_DECIMALS = /^\d+(\.\d{1,2})?$/;

const ticketPrice = z
  .number()
  .positive('must be greater than 0')
  .max(MAX_TICKET_PRICE, `must be at most ${MAX_TICKET_PRICE}`)
  .refine((value) => AT_MOST_TWO_DECIMALS.test(String(value)), 'must have at most 2 decimal places')
  // The domain keeps money as an exact string. After the checks above toFixed(2) cannot round.
  .transform((value) => value.toFixed(2));

const seatsAvailable = z
  .number()
  .int('must be a whole number')
  .min(0, 'must be 0 or more')
  .max(MAX_SEATS, `must be at most ${MAX_SEATS}`);

export const createEventSchema = z.object({
  code: eventCode,
  name: nonBlank,
  venue: nonBlank,
  category: z.enum(EVENT_CATEGORIES),
  dateTime: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  ticketPrice,
  seatsAvailable,
});

const priceFilter = z.preprocess(
  blankToUndefined,
  z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, 'must be an amount like 10 or 10.50')
    .optional(),
);

/**
 * Every field optional. Seats go up only through add-seats and change only through bookings, so
 * a seatsAvailable key is refused outright (rather than silently dropped like other unknown keys):
 * an admin must never think they overwrote the count.
 */
export const updateEventSchema = createEventSchema
  .omit({ seatsAvailable: true })
  .partial()
  .extend({
    seatsAvailable: z
      .never({ error: 'cannot be changed here; use POST /api/events/:id/add-seats to add seats' })
      .optional(),
  })
  .refine((changes) => Object.values(changes).some((value) => value !== undefined), {
    error: 'at least one field to update is required',
  });

export const addSeatsSchema = z.object({
  seats: z
    .number()
    .int('must be a whole number')
    .min(1, 'must be at least 1')
    .max(MAX_SEATS, `must be at most ${MAX_SEATS}`),
});

export const eventIdParamsSchema = z.object({ id: z.uuid() });

const DATE_ONLY_LENGTH = 'YYYY-MM-DD'.length;

/**
 * A search date is either an exact ISO datetime or a plain UTC calendar day. A plain day means
 * "from its first millisecond" for a lower bound and "to its last" for an upper bound, so
 * dateTo=2027-03-01 includes everything on the 1st.
 */
function dateFilter(bound: 'start' | 'end') {
  const dayTime = bound === 'start' ? 'T00:00:00.000Z' : 'T23:59:59.999Z';
  return z.preprocess(
    blankToUndefined,
    z
      .union([z.iso.datetime({ offset: true }), z.iso.date()], {
        error: 'must be an ISO date (2027-03-01) or datetime (2027-03-01T18:00:00Z)',
      })
      .transform((value) => new Date(value.length === DATE_ONLY_LENGTH ? value + dayTime : value))
      .optional(),
  );
}

export const searchEventsSchema = z.object({
  name: optionalText,
  venue: optionalText,
  category: z.preprocess(blankToUndefined, z.enum(EVENT_CATEGORIES).optional()),
  minPrice: priceFilter,
  maxPrice: priceFilter,
  dateFrom: dateFilter('start'),
  dateTo: dateFilter('end'),
});

/** What the controllers receive once validateBody / validateQuery have run. */
export type CreateEventBody = z.infer<typeof createEventSchema>;
export type UpdateEventBody = z.infer<typeof updateEventSchema>;
export type AddSeatsBody = z.infer<typeof addSeatsSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsSchema>;
