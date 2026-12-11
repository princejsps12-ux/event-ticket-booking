import { prisma } from '../../src/lib/prisma';
import { PrismaEventRepository } from '../../src/repositories/PrismaEventRepository';
import { seedDemoEvents } from '../../src/seed/seedDemoEvents';
import { resetDb } from '../helpers/db';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-12-11T10:00:00Z');

function runSeed(at: Date = now) {
  return seedDemoEvents({ events: new PrismaEventRepository(prisma) }, at);
}

function daysAfter(date: Date, from: Date): number {
  return (date.getTime() - from.getTime()) / DAY;
}

/** The wall-clock time (HH:MM) in India Standard Time, UTC+05:30 with no daylight saving. */
function istClockTime(date: Date): string {
  const ist = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(11, 16);
}

/** The sold-out and nearly sold-out events: the only ones with 5 seats or fewer. */
const isScarce = (event: { seatsAvailable: number }) => event.seatsAvailable <= 5;

describe('seedDemoEvents', () => {
  beforeEach(resetDb);

  it('creates a varied set of events that all start after the given time', async () => {
    const result = await runSeed();

    const events = await prisma.event.findMany();
    expect(result).toEqual({ created: events.length, rescheduled: 0 });
    expect(events.length).toBeGreaterThanOrEqual(6);
    expect(events.every((event) => event.dateTime > now)).toBe(true);
    expect(new Set(events.map((event) => event.category)).size).toBeGreaterThanOrEqual(3);
  });

  it('includes one sold-out event and one nearly sold-out event, the rest well stocked', async () => {
    await runSeed();

    const seats = (await prisma.event.findMany()).map((event) => event.seatsAvailable);
    expect(seats.filter((count) => count === 0)).toHaveLength(1);
    expect(seats.filter((count) => count >= 1 && count <= 5)).toHaveLength(1);
    expect(seats.filter((count) => count >= 50).length).toBeGreaterThanOrEqual(4);
  });

  it('dates well stocked events 1 to 3 months out and the scarce ones 2 to 4 weeks out', async () => {
    await runSeed();

    const events = await prisma.event.findMany();
    const scarce = events.filter(isScarce);
    const stocked = events.filter((event) => !isScarce(event));
    expect(scarce).toHaveLength(2);
    for (const event of scarce) {
      expect(daysAfter(event.dateTime, now)).toBeGreaterThanOrEqual(14);
      expect(daysAfter(event.dateTime, now)).toBeLessThanOrEqual(28);
    }
    for (const event of stocked) {
      expect(daysAfter(event.dateTime, now)).toBeGreaterThanOrEqual(30);
      expect(daysAfter(event.dateTime, now)).toBeLessThanOrEqual(90);
    }
  });

  it('starts each event at a realistic local time in IST, stored as UTC', async () => {
    await runSeed();

    const expected = { CONCERT: '19:30', CONFERENCE: '10:00', SPORTS: '06:00', THEATRE: '20:00' };
    for (const event of await prisma.event.findMany()) {
      expect(istClockTime(event.dateTime)).toBe(expected[event.category]);
    }
  });

  it('on a later run moves existing events to fresh dates and touches nothing else', async () => {
    await runSeed();
    const before = await prisma.event.findMany({ orderBy: { code: 'asc' } });
    expect(before.length).toBeGreaterThan(0);
    await prisma.event.update({
      where: { id: before[0].id },
      data: { ticketPrice: '1.00', seatsAvailable: 7 },
    });
    const later = new Date(now.getTime() + 60 * DAY);

    const result = await runSeed(later);

    expect(result).toEqual({ created: 0, rescheduled: before.length });
    const after = await prisma.event.findMany({ orderBy: { code: 'asc' } });
    expect(after).toHaveLength(before.length);
    expect(after.every((event) => event.dateTime > later)).toBe(true);
    expect(after[0].ticketPrice.toString()).toBe('1');
    expect(after[0].seatsAvailable).toBe(7);
    expect(after.slice(1).map((event) => event.seatsAvailable)).toEqual(
      before.slice(1).map((event) => event.seatsAvailable),
    );
  });
});
