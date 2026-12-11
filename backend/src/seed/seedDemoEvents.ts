import { EventCategory, NewEvent } from '../domain/event';
import { EventRepository } from '../repositories/EventRepository';

export interface SeedDemoEventsResult {
  created: number;
  rescheduled: number;
  /** Existing events whose seat count was put back to the seeded value. */
  restored: number;
  /** Existing events whose seats were left alone because a confirmed booking exists. */
  keptForBookings: number;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** India Standard Time is UTC+05:30 all year (no daylight saving). */
const IST_OFFSET_MS = 5.5 * HOUR;

/** Local start time in IST for each category, as hours and minutes. */
const START_TIME_IST: Record<EventCategory, { hours: number; minutes: number }> = {
  CONCERT: { hours: 19, minutes: 30 },
  CONFERENCE: { hours: 10, minutes: 0 },
  SPORTS: { hours: 6, minutes: 0 },
  THEATRE: { hours: 20, minutes: 0 },
};

/** The instant at which the IST calendar day of `day` shows the category's usual start time. */
function startAt(day: Date, category: EventCategory): Date {
  const { hours, minutes } = START_TIME_IST[category];
  const istDay = new Date(day.getTime() + IST_OFFSET_MS);
  const utcMidnightOfIstDay = Date.UTC(
    istDay.getUTCFullYear(),
    istDay.getUTCMonth(),
    istDay.getUTCDate(),
  );
  return new Date(utcMidnightOfIstDay + (hours * 60 + minutes) * 60_000 - IST_OFFSET_MS);
}

/** Dates are offsets from "now" (start times come from the category), so the demo events are upcoming whenever the seed runs. */
const DEMO_EVENTS: ReadonlyArray<Omit<NewEvent, 'dateTime'> & { startsInDays: number }> = [
  {
    code: 'DEMO-JAZZ',
    name: 'Midnight Jazz Under the Stars',
    venue: 'Blue Note Amphitheatre, Mumbai',
    category: 'CONCERT',
    ticketPrice: '1499.00',
    seatsAvailable: 250,
    startsInDays: 40,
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
    startsInDays: 80,
  },
  {
    code: 'DEMO-AICONF',
    name: 'Applied AI Summit',
    venue: 'HICC, Hyderabad',
    category: 'CONFERENCE',
    ticketPrice: '7500.00',
    seatsAvailable: 150,
    startsInDays: 60,
  },
  {
    code: 'DEMO-DERBY',
    name: 'City Derby: Mumbai FC vs Delhi United',
    venue: 'Football Arena, Mumbai',
    category: 'SPORTS',
    ticketPrice: '799.00',
    seatsAvailable: 800,
    startsInDays: 35,
  },
  {
    code: 'DEMO-MARATHON',
    name: 'Harbour 10K Charity Run',
    venue: 'Marine Drive, Mumbai',
    category: 'SPORTS',
    ticketPrice: '350.00',
    seatsAvailable: 1200,
    startsInDays: 55,
  },
  {
    code: 'DEMO-HAMLET',
    name: 'Hamlet: A Modern Staging',
    venue: 'Royal Opera House, Mumbai',
    category: 'THEATRE',
    ticketPrice: '1250.00',
    seatsAvailable: 120,
    startsInDays: 45,
  },
  {
    code: 'DEMO-GALA',
    name: 'New Year Gala Concert (Sold Out)',
    venue: 'Grand Hall, Delhi',
    category: 'CONCERT',
    ticketPrice: '3999.00',
    seatsAvailable: 0,
    startsInDays: 21,
  },
];

type SeatsOutcome = 'unchanged' | 'restored' | 'kept';

/**
 * Moves the event with this code to a new date and, unless it has a confirmed booking, puts its
 * seat count back to the seeded value. Null if the event vanished since the create.
 */
async function refresh(
  events: EventRepository,
  code: string,
  dateTime: Date,
  seeded: number,
): Promise<SeatsOutcome | null> {
  const existing = await events.findByCode(code);
  if (!existing) return null;
  const moved = await events.update(existing.id, { dateTime });
  if (!moved.ok) return null;
  if (existing.seatsAvailable === seeded) return 'unchanged';
  const restored = await events.restoreSeats(existing.id, seeded);
  if (restored.ok) return 'restored';
  return restored.reason === 'HAS_CONFIRMED_BOOKINGS' ? 'kept' : 'unchanged';
}

/**
 * Inserts a handful of realistic events so a fresh deployment is not empty: a nearly sold-out
 * one and a sold-out one among them. Well stocked events start 1 to 3 months out and the two
 * scarce ones 2 to 4 weeks out, so nothing expires while the demo is being reviewed.
 *
 * Safe to run repeatedly, and it doubles as the daily demo reset: an event whose code already
 * exists has its date moved to the same offset from "now", so the demo stays upcoming, and its
 * seats put back to the seeded value unless a confirmed booking exists (then they are kept, so
 * the booking and the count stay consistent). Price and every other field, including an admin's
 * edits, are left alone.
 */
export async function seedDemoEvents(
  { events }: { events: EventRepository },
  now: Date = new Date(),
): Promise<SeedDemoEventsResult> {
  const result: SeedDemoEventsResult = {
    created: 0,
    rescheduled: 0,
    restored: 0,
    keptForBookings: 0,
  };
  for (const { startsInDays, ...event } of DEMO_EVENTS) {
    const dateTime = startAt(new Date(now.getTime() + startsInDays * DAY), event.category);
    const outcome = await events.create({ ...event, dateTime });
    if (outcome.ok) {
      result.created += 1;
      continue;
    }
    const seats = await refresh(events, event.code, dateTime, event.seatsAvailable);
    if (seats === null) continue;
    result.rescheduled += 1;
    if (seats === 'restored') result.restored += 1;
    if (seats === 'kept') result.keptForBookings += 1;
  }
  return result;
}
