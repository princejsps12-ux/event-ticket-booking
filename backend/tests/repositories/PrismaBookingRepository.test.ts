import { prisma } from '../../src/lib/prisma';
import { PrismaBookingRepository } from '../../src/repositories/PrismaBookingRepository';
import { createBooking, createEvent, createUser, daysFromNow, resetDb } from '../helpers/db';

// The instant a request is judged at is also the instant it is stamped with, so a booking's
// bookedAt and cancelledAt come from the same clock as the "has the event started" check
// (and a test can pin that clock). The database default clock is not used.
describe('PrismaBookingRepository timestamps', () => {
  const repository = new PrismaBookingRepository(prisma);

  beforeEach(resetDb);

  it('stores the instant it was booked at as bookedAt', async () => {
    const user = await createUser();
    const event = await createEvent({ dateTime: daysFromNow(30) });
    const bookedAt = new Date('2026-01-15T10:30:00.000Z');

    await repository.bookTickets({ userId: user.id, eventId: event.id, tickets: 2, bookedAt });

    const stored = await prisma.booking.findFirstOrThrow();
    expect(stored.bookedAt).toEqual(bookedAt);
  });

  it('stores the instant it was cancelled at as cancelledAt', async () => {
    const user = await createUser();
    const event = await createEvent({ dateTime: daysFromNow(30) });
    const booking = await createBooking({ user, event });
    const cancelledAt = new Date('2026-02-20T08:00:00.000Z');

    await repository.cancel({ id: booking.id, cancelledAt });

    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(stored.cancelledAt).toEqual(cancelledAt);
  });

  it('judges whether the event has started at the same instant it books at', async () => {
    const user = await createUser();
    const event = await createEvent({ dateTime: new Date('2026-06-01T12:00:00.000Z') });

    const before = await repository.bookTickets({
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      bookedAt: new Date('2026-06-01T11:59:59.000Z'),
    });
    const after = await repository.bookTickets({
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      bookedAt: new Date('2026-06-01T12:00:01.000Z'),
    });

    expect(before).not.toBeNull();
    expect(after).toBeNull();
  });
});
