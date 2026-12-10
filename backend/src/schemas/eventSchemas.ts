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
  .refine(
    (value) => AT_MOST_TWO_DECIMALS.test(String(value)),
    'must have at most 2 decimal places',
  );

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

export const searchEventsSchema = z.object({
  name: optionalText,
  venue: optionalText,
  category: z.preprocess(blankToUndefined, z.enum(EVENT_CATEGORIES).optional()),
  minPrice: priceFilter,
  maxPrice: priceFilter,
});
