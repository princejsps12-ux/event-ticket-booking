import { z } from 'zod';
import { EVENT_CATEGORIES } from '../domain/event';

/** One canonical form, so ' con-1' and 'CON-1' can never be two different events. */
const eventCode = z.string().trim().toUpperCase();

export const createEventSchema = z.object({
  code: eventCode,
  name: z.string(),
  venue: z.string(),
  category: z.enum(EVENT_CATEGORIES),
  dateTime: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  ticketPrice: z.number(),
  seatsAvailable: z.number(),
});
