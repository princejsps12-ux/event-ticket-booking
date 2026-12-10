import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearerFor } from '../helpers/auth';
import { createBooking, createEvent, createUser, resetDb } from '../helpers/db';

describe('POST /api/bookings/:id/cancel', () => {
  const app = createApp();

  beforeEach(resetDb);

  type User = Awaited<ReturnType<typeof createUser>>;

  const cancel = (user: User, bookingId: string) =>
    request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', bearerFor(user));

  const seatsOf = async (id: string) =>
    (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  it('requires login', async () => {
    const response = await request(app).post(
      '/api/bookings/3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f/cancel',
    );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  describe('by the user who made the booking', () => {
    it('marks it CANCELLED with a cancelledAt and returns it', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 7 });
      const booking = await createBooking({ user, event, tickets: 3 });
      const before = Date.now();

      const response = await cancel(user, booking.id);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: booking.id,
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        status: 'CANCELLED',
        cancelledAt: expect.any(String),
      });
      const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(stored.status).toBe('CANCELLED');
      expect(stored.cancelledAt?.getTime()).toBeGreaterThanOrEqual(before - 1000);
      expect(stored.cancelledAt?.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
    });

    it('gives the tickets back to seatsAvailable', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 7 });
      const booking = await createBooking({ user, event, tickets: 3 });

      await cancel(user, booking.id);

      expect(await seatsOf(event.id)).toBe(10);
    });

    it('leaves every other booking of the event untouched', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 5 });
      const mine = await createBooking({ user, event, tickets: 2 });
      const other = await createBooking({ user, event, tickets: 3 });

      await cancel(user, mine.id);

      const untouched = await prisma.booking.findUniqueOrThrow({ where: { id: other.id } });
      expect(untouched.status).toBe('CONFIRMED');
      expect(untouched.cancelledAt).toBeNull();
    });
  });
});
