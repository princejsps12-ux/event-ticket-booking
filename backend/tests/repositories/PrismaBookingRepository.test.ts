import { prisma } from '../../src/lib/prisma';
import { PrismaBookingRepository } from '../../src/repositories/PrismaBookingRepository';
import { createBooking, createEvent, createUser, daysFromNow, resetDb } from '../helpers/db';

const UNKNOWN_ID = '3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f';

// Real test database. The repository owns the atomic WHERE clauses, so it is also the one that
// can say why a request matched nothing; the service only turns each reason into an AppError.
describe('PrismaBookingRepository', () => {
  const repository = new PrismaBookingRepository(prisma);

  beforeEach(resetDb);

  const seatsOf = async (id: string) =>
    (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  describe('bookTickets', () => {
    const book = (userId: string, eventId: string, tickets: number, bookedAt = new Date()) =>
      repository.bookTickets({ userId, eventId, tickets, bookedAt });

    it('returns the confirmed booking, with the price snapshot, as a successful outcome', async () => {
      const user = await createUser();
      const event = await createEvent({ ticketPrice: '50.00', seatsAvailable: 10 });

      const outcome = await book(user.id, event.id, 2);

      expect(outcome).toEqual({
        ok: true,
        value: expect.objectContaining({
          userId: user.id,
          eventId: event.id,
          tickets: 2,
          unitPrice: '50.00',
          totalPrice: '100.00',
          status: 'CONFIRMED',
        }),
      });
      expect(await seatsOf(event.id)).toBe(8);
    });

    it('stores the instant it was booked at as bookedAt', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(30) });
      const bookedAt = new Date('2026-01-15T10:30:00.000Z');

      await book(user.id, event.id, 2, bookedAt);

      const stored = await prisma.booking.findFirstOrThrow();
      expect(stored.bookedAt).toEqual(bookedAt);
    });

    it('reports an unknown event as EVENT_NOT_FOUND', async () => {
      const user = await createUser();

      await expect(book(user.id, UNKNOWN_ID, 1)).resolves.toEqual({
        ok: false,
        reason: 'EVENT_NOT_FOUND',
      });
      expect(await prisma.booking.count()).toBe(0);
    });

    it('reports an event that has started as EVENT_STARTED, even when it is also sold out', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(-1), seatsAvailable: 0 });

      await expect(book(user.id, event.id, 1)).resolves.toEqual({
        ok: false,
        reason: 'EVENT_STARTED',
      });
    });

    it('counts an event starting exactly at the booking instant as started', async () => {
      const user = await createUser();
      const startsAt = new Date('2026-06-01T12:00:00.000Z');
      const event = await createEvent({ dateTime: startsAt });

      await expect(book(user.id, event.id, 1, startsAt)).resolves.toEqual({
        ok: false,
        reason: 'EVENT_STARTED',
      });
      await expect(
        book(user.id, event.id, 1, new Date('2026-06-01T11:59:59.000Z')),
      ).resolves.toMatchObject({ ok: true });
    });

    it('reports too many tickets as NOT_ENOUGH_SEATS with the seats left, and changes nothing', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 3 });

      await expect(book(user.id, event.id, 4)).resolves.toEqual({
        ok: false,
        reason: 'NOT_ENOUGH_SEATS',
        seatsLeft: 3,
      });
      expect(await seatsOf(event.id)).toBe(3);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('reports a sold-out event as NOT_ENOUGH_SEATS with none left', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 0 });

      await expect(book(user.id, event.id, 1)).resolves.toEqual({
        ok: false,
        reason: 'NOT_ENOUGH_SEATS',
        seatsLeft: 0,
      });
    });
  });

  describe('cancel', () => {
    const cancel = (id: string, cancelledAt = new Date()) => repository.cancel({ id, cancelledAt });

    it('returns the cancelled booking as a successful outcome and gives the tickets back', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 7 });
      const booking = await createBooking({ user, event, tickets: 3 });

      const outcome = await cancel(booking.id);

      expect(outcome).toEqual({
        ok: true,
        value: expect.objectContaining({ id: booking.id, status: 'CANCELLED', tickets: 3 }),
      });
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('stores the instant it was cancelled at as cancelledAt', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(30) });
      const booking = await createBooking({ user, event });
      const cancelledAt = new Date('2026-02-20T08:00:00.000Z');

      await cancel(booking.id, cancelledAt);

      const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(stored.cancelledAt).toEqual(cancelledAt);
    });

    it('reports an unknown booking as BOOKING_NOT_FOUND', async () => {
      await expect(cancel(UNKNOWN_ID)).resolves.toEqual({
        ok: false,
        reason: 'BOOKING_NOT_FOUND',
      });
    });

    it('reports a booking that is already cancelled as ALREADY_CANCELLED and returns no seats', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 7 });
      const booking = await createBooking({
        user,
        event,
        tickets: 3,
        status: 'CANCELLED',
        cancelledAt: daysFromNow(-1),
      });

      await expect(cancel(booking.id)).resolves.toEqual({
        ok: false,
        reason: 'ALREADY_CANCELLED',
      });
      expect(await seatsOf(event.id)).toBe(7);
    });

    it('reports an event that has started as EVENT_STARTED and changes nothing', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(-1), seatsAvailable: 7 });
      const booking = await createBooking({ user, event, tickets: 3 });

      await expect(cancel(booking.id)).resolves.toEqual({
        ok: false,
        reason: 'EVENT_STARTED',
      });
      const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(stored.status).toBe('CONFIRMED');
      expect(await seatsOf(event.id)).toBe(7);
    });

    it('names ALREADY_CANCELLED first when the booking is cancelled and the event has started', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(-1) });
      const booking = await createBooking({
        user,
        event,
        status: 'CANCELLED',
        cancelledAt: daysFromNow(-2),
      });

      await expect(cancel(booking.id)).resolves.toEqual({
        ok: false,
        reason: 'ALREADY_CANCELLED',
      });
    });
  });
});
