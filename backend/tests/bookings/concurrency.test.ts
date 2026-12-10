import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearerFor } from '../helpers/auth';
import { createBooking, createEvent, createUser, resetDb } from '../helpers/db';

// Real HTTP requests, real transactions, real Postgres: no mocks. Every request in a batch is
// fired before any response is awaited, so the database sees them interleaved.
describe('concurrency', () => {
  const app = createApp();

  beforeEach(resetDb);

  type User = Awaited<ReturnType<typeof createUser>>;

  const createUsers = async (count: number): Promise<User[]> => {
    const users: User[] = [];
    for (let i = 0; i < count; i++) users.push(await createUser({ email: `user${i}@example.com` }));
    return users;
  };

  const book = (user: User, eventId: string, tickets: number) =>
    request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', bearerFor(user))
      .send({ tickets });

  const cancel = (user: User, bookingId: string) =>
    request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', bearerFor(user));

  const seatsOf = async (id: string) =>
    (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  const countBy = (responses: { status: number }[], status: number) =>
    responses.filter((response) => response.status === status).length;

  describe('booking', () => {
    it('never oversells: 10 parallel requests for 1 ticket on 5 seats, exactly 5 succeed', async () => {
      const event = await createEvent({ seatsAvailable: 5 });
      const users = await createUsers(10);

      const responses = await Promise.all(users.map((user) => book(user, event.id, 1)));

      expect(countBy(responses, 201)).toBe(5);
      expect(countBy(responses, 400)).toBe(5);
      for (const failed of responses.filter((response) => response.status === 400)) {
        expect(failed.body.error.code).toBe('NOT_ENOUGH_SEATS');
      }
      expect(await seatsOf(event.id)).toBe(0);
      expect(await prisma.booking.count()).toBe(5);
    });

    it('respects the boundary with bigger orders: 4 requests for 2 tickets on 5 seats', async () => {
      const event = await createEvent({ seatsAvailable: 5 });
      const users = await createUsers(4);

      const responses = await Promise.all(users.map((user) => book(user, event.id, 2)));

      expect(countBy(responses, 201)).toBe(2);
      expect(countBy(responses, 400)).toBe(2);
      expect(await seatsOf(event.id)).toBe(1);
      const sold = await prisma.booking.aggregate({ _sum: { tickets: true } });
      expect(sold._sum.tickets).toBe(4);
    });
  });

  describe('cancelling', () => {
    it.each([2, 5, 10])(
      'returns the seats once when %i cancel requests for one booking arrive together',
      async (parallel) => {
        const user = await createUser();
        const event = await createEvent({ seatsAvailable: 7 });
        const booking = await createBooking({ user, event, tickets: 3 });

        const responses = await Promise.all(
          Array.from({ length: parallel }, () => cancel(user, booking.id)),
        );

        expect(countBy(responses, 200)).toBe(1);
        expect(countBy(responses, 409)).toBe(parallel - 1);
        for (const failed of responses.filter((response) => response.status === 409)) {
          expect(failed.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
        }
        expect(await seatsOf(event.id)).toBe(10);
      },
    );
  });

  describe('booking and cancelling at the same time', () => {
    it('conserves seats: seatsAvailable plus confirmed tickets always equals the total', async () => {
      const total = 10;
      const event = await createEvent({ seatsAvailable: 4 });
      const users = await createUsers(14);
      const holders = users.slice(0, 6);
      const newcomers = users.slice(6);
      const existing = await Promise.all(
        holders.map((user) => createBooking({ user, event, tickets: 1 })),
      );

      await Promise.all([
        ...existing.map((booking, i) => cancel(holders[i], booking.id)),
        ...newcomers.map((user) => book(user, event.id, 1)),
      ]);

      const confirmed = await prisma.booking.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { tickets: true },
      });
      const seats = await seatsOf(event.id);
      expect(seats).toBeGreaterThanOrEqual(0);
      expect(seats + (confirmed._sum.tickets ?? 0)).toBe(total);
    });
  });
});
