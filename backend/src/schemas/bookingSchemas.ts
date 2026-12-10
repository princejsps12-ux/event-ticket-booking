import { z } from 'zod';
import { MAX_SEATS } from '../domain/event';

/** No event can have more seats than MAX_SEATS, so no booking can ask for more tickets either. */
export const bookTicketsSchema = z.object({
  tickets: z
    .number()
    .int('must be a whole number')
    .min(1, 'must be at least 1')
    .max(MAX_SEATS, `must be at most ${MAX_SEATS}`),
});
