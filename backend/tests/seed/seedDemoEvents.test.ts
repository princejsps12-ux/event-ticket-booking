import { prisma } from '../../src/lib/prisma';
import { PrismaEventRepository } from '../../src/repositories/PrismaEventRepository';
import { seedDemoEvents } from '../../src/seed/seedDemoEvents';
import { resetDb } from '../helpers/db';

const now = new Date('2026-12-11T10:00:00Z');

function runSeed() {
  return seedDemoEvents({ events: new PrismaEventRepository(prisma) }, now);
}

describe('seedDemoEvents', () => {
  beforeEach(resetDb);

  it('creates a varied set of events that all start after the given time', async () => {
    const result = await runSeed();

    const events = await prisma.event.findMany();
    expect(result).toEqual({ created: events.length, skipped: 0 });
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

  it('is idempotent: a second run creates nothing and leaves edited events alone', async () => {
    await runSeed();
    expect(await prisma.event.count()).toBeGreaterThan(0);
    const [first] = await prisma.event.findMany({ orderBy: { code: 'asc' } });
    await prisma.event.update({ where: { id: first.id }, data: { ticketPrice: '1.00' } });

    const second = await runSeed();

    expect(second.created).toBe(0);
    expect(second.skipped).toBe(await prisma.event.count());
    const after = await prisma.event.findUniqueOrThrow({ where: { id: first.id } });
    expect(after.ticketPrice.toString()).toBe('1');
  });
});
