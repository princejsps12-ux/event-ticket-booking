import { NewEvent } from '../domain/event';
import { EventRepository } from '../repositories/EventRepository';

export interface SeedDemoEventsResult {
  created: number;
  rescheduled: number;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Dates are offsets from "now", so the demo events are upcoming whenever the seed runs. */
const DEMO_EVENTS: ReadonlyArray<Omit<NewEvent, 'dateTime'> & { startsInDays: number }> = [
  {
    code: 'DEMO-JAZZ',
    name: 'Midnight Jazz Under the Stars',
    venue: 'Blue Note Amphitheatre, Mumbai',
    category: 'CONCERT',
    ticketPrice: '1499.00',
    seatsAvailable: 250,
    startsInDays: 9,
  },
  {
    code: 'DEMO-INDIE',
    name: 'Indie Sunrise Festival',
    venue: 'Lakeside Grounds, Pune',
    category: 'CONCERT',
    ticketPrice: '2499.00',
    seatsAvailable: 5,
    startsInDays: 16,
  },
  {
    code: 'DEMO-DEVCON',
    name: 'DevCon India 2027',
    venue: 'Bangalore International Centre',
    category: 'CONFERENCE',
    ticketPrice: '4999.00',
    seatsAvailable: 400,
    startsInDays: 30,
  },
  {
    code: 'DEMO-AICONF',
    name: 'Applied AI Summit',
    venue: 'HICC, Hyderabad',
    category: 'CONFERENCE',
    ticketPrice: '7500.00',
    seatsAvailable: 150,
    startsInDays: 45,
  },
  {
    code: 'DEMO-DERBY',
    name: 'City Derby: Mumbai FC vs Delhi United',
    venue: 'Football Arena, Mumbai',
    category: 'SPORTS',
    ticketPrice: '799.00',
    seatsAvailable: 800,
    startsInDays: 12,
  },
  {
    code: 'DEMO-MARATHON',
    name: 'Harbour 10K Charity Run',
    venue: 'Marine Drive, Mumbai',
    category: 'SPORTS',
    ticketPrice: '350.00',
    seatsAvailable: 1200,
    startsInDays: 21,
  },
  {
    code: 'DEMO-HAMLET',
    name: 'Hamlet: A Modern Staging',
    venue: 'Royal Opera House, Mumbai',
    category: 'THEATRE',
    ticketPrice: '1250.00',
    seatsAvailable: 120,
    startsInDays: 7,
  },
  {
    code: 'DEMO-GALA',
    name: 'New Year Gala Concert (Sold Out)',
    venue: 'Grand Hall, Delhi',
    category: 'CONCERT',
    ticketPrice: '3999.00',
    seatsAvailable: 0,
    startsInDays: 20,
  },
];

/**
 * Inserts a handful of realistic events so a fresh deployment is not empty: a nearly sold-out
 * one and a sold-out one among them. Safe to run repeatedly: an event whose code already exists
 * is left exactly as it is, so an admin's edits are never overwritten.
 */
export async function seedDemoEvents(
  { events }: { events: EventRepository },
  now: Date = new Date(),
): Promise<SeedDemoEventsResult> {
  const result: SeedDemoEventsResult = { created: 0, rescheduled: 0 };
  for (const { startsInDays, ...event } of DEMO_EVENTS) {
    const dateTime = new Date(now.getTime() + startsInDays * DAY + 18 * HOUR);
    const outcome = await events.create({ ...event, dateTime });
    if (outcome.ok) result.created += 1;
    else result.rescheduled += 1;
  }
  return result;
}
