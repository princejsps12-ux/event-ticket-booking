import { prisma } from '../../src/lib/prisma';
import { createEvent, resetDb } from '../helpers/db';

// The zod rules guard the API, but this CHECK is the last line of defence against overselling:
// even code that skips validation can never leave an event with a negative seat count.
describe('Event.seatsAvailable CHECK constraint', () => {
  beforeEach(resetDb);

  it('rejects creating an event with negative seats, straight through Prisma', async () => {
    await expect(createEvent({ seatsAvailable: -1 })).rejects.toThrow(
      /Event_seatsAvailable_non_negative/,
    );
  });

  it('rejects an update that would take seats below zero', async () => {
    const event = await createEvent({ seatsAvailable: 2 });

    await expect(
      prisma.event.update({ where: { id: event.id }, data: { seatsAvailable: { decrement: 3 } } }),
    ).rejects.toThrow(/Event_seatsAvailable_non_negative/);

    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(
      2,
    );
  });

  it('allows seats to reach exactly zero', async () => {
    const event = await createEvent({ seatsAvailable: 2 });

    const updated = await prisma.event.update({
      where: { id: event.id },
      data: { seatsAvailable: { decrement: 2 } },
    });

    expect(updated.seatsAvailable).toBe(0);
  });
});
