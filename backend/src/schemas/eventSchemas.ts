import { z } from 'zod';
import { EVENT_CATEGORIES } from '../domain/event';

export const createEventSchema = z.object({
  code: z.string(),
  name: z.string(),
  venue: z.string(),
  category: z.enum(EVENT_CATEGORIES),
  dateTime: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  ticketPrice: z.number(),
  seatsAvailable: z.number(),
});
