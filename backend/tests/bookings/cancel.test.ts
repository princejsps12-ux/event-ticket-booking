import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearerFor } from '../helpers/auth';
import { createBooking, createEvent, createUser, daysFromNow, resetDb } from '../helpers/db';

const UNKNOWN_ID = '3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f';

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

  describe('by someone else', () => {
    it.each([
      ['another user', 'USER' as const],
      ['an admin', 'ADMIN' as const],
    ])('refuses %s with 403 FORBIDDEN and changes nothing', async (_label, role) => {
      const owner = await createUser({ email: 'owner@example.com' });
      const intruder = await createUser({ email: 'intruder@example.com', role });
      const event = await createEvent({ seatsAvailable: 7 });
      const booking = await createBooking({ user: owner, event, tickets: 3 });

      const response = await cancel(intruder, booking.id);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(response.body.error.message).toMatch(/own booking/);
      const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(stored.status).toBe('CONFIRMED');
      expect(stored.cancelledAt).toBeNull();
      expect(await seatsOf(event.id)).toBe(7);
    });
  });

  describe('lookup', () => {
    it('returns 404 BOOKING_NOT_FOUND for an unknown id', async () => {
      const user = await createUser();

      const response = await cancel(user, UNKNOWN_ID);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        error: { code: 'BOOKING_NOT_FOUND', message: 'Booking not found' },
      });
    });

    it('rejects a malformed id with 400', async () => {
      const user = await createUser();

      const response = await cancel(user, 'not-a-uuid');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('a booking that is already cancelled', () => {
    it('is refused with 409 BOOKING_ALREADY_CANCELLED and changes nothing', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 10 });
      const cancelledAt = new Date('2027-01-02T10:00:00Z');
      const booking = await createBooking({ user, event, status: 'CANCELLED', cancelledAt });

      const response = await cancel(user, booking.id);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: {
          code: 'BOOKING_ALREADY_CANCELLED',
          message: 'This booking has already been cancelled',
        },
      });
      const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(stored.cancelledAt).toEqual(cancelledAt);
      expect(await seatsOf(event.id)).toBe(10);
    });

    it('does not return the tickets a second time when cancelled twice in a row', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 7 });
      const booking = await createBooking({ user, event, tickets: 3 });

      const first = await cancel(user, booking.id);
      const second = await cancel(user, booking.id);

      expect(first.status).toBe(200);
      expect(second.status).toBe(409);
      expect(await seatsOf(event.id)).toBe(10);
    });
  });

  describe('once the event has started', () => {
    it('is refused with 409 EVENT_ALREADY_STARTED and changes nothing', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(-1), seatsAvailable: 7 });
      const booking = await createBooking({ user, event, tickets: 3 });

      const response = await cancel(user, booking.id);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: { code: 'EVENT_ALREADY_STARTED', message: 'This event has already started' },
      });
      const stored = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(stored.status).toBe('CONFIRMED');
      expect(stored.cancelledAt).toBeNull();
      expect(await seatsOf(event.id)).toBe(7);
    });

    it('still reports a booking that was already cancelled as such', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(-1) });
      const booking = await createBooking({
        user,
        event,
        status: 'CANCELLED',
        cancelledAt: daysFromNow(-2),
      });

      const response = await cancel(user, booking.id);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
    });
  });
});
