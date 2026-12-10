import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer, bearerFor } from '../helpers/auth';
import { createEvent, createUser, daysFromNow, resetDb } from '../helpers/db';

const UNKNOWN_ID = '3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f';

describe('POST /api/events/:id/book', () => {
  const app = createApp();

  beforeEach(resetDb);

  type Booker = Awaited<ReturnType<typeof createUser>>;

  const book = (user: Booker, eventId: string, body: unknown) =>
    request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', bearerFor(user))
      .send(body as object);

  const seatsOf = async (id: string) =>
    (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  it('requires login', async () => {
    const event = await createEvent();

    const response = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('confirms the booking for the logged-in user and returns it with 201', async () => {
    const user = await createUser();
    const event = await createEvent({ ticketPrice: '50.00' });

    const response = await book(user, event.id, { tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      unitPrice: '50.00',
      totalPrice: '100.00',
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
      cancelledAt: null,
    });
  });

  it('stores the booking: user, event, tickets, prices, status and bookedAt', async () => {
    const user = await createUser();
    const event = await createEvent({ ticketPrice: '50.00' });
    const before = Date.now();

    const response = await book(user, event.id, { tickets: 2 });

    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: response.body.id } });
    expect(stored).toMatchObject({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      status: 'CONFIRMED',
      cancelledAt: null,
    });
    expect(stored.unitPrice.toFixed(2)).toBe('50.00');
    expect(stored.totalPrice.toFixed(2)).toBe('100.00');
    expect(stored.bookedAt.getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(stored.bookedAt.getTime()).toBeLessThanOrEqual(Date.now() + 1000);
  });

  it('takes the tickets off seatsAvailable', async () => {
    const user = await createUser();
    const event = await createEvent({ seatsAvailable: 10 });

    await book(user, event.id, { tickets: 3 });

    expect(await seatsOf(event.id)).toBe(7);
  });

  it('computes the total as exact decimal math, with no floating-point drift', async () => {
    const user = await createUser();
    const event = await createEvent({ ticketPrice: '19.99' });

    const response = await book(user, event.id, { tickets: 3 });

    expect(response.body).toMatchObject({ unitPrice: '19.99', totalPrice: '59.97' });
  });

  it('keeps the price it was booked at when the admin changes the price later', async () => {
    const user = await createUser();
    const event = await createEvent({ ticketPrice: '50.00' });
    const first = await book(user, event.id, { tickets: 2 });

    const change = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', bearer('ADMIN'))
      .send({ ticketPrice: 80 });
    expect(change.status).toBe(200);
    const second = await book(user, event.id, { tickets: 2 });

    const stored = await prisma.booking.findUniqueOrThrow({ where: { id: first.body.id } });
    expect(stored.unitPrice.toFixed(2)).toBe('50.00');
    expect(stored.totalPrice.toFixed(2)).toBe('100.00');
    expect(second.body).toMatchObject({ unitPrice: '80.00', totalPrice: '160.00' });
  });

  describe('validation', () => {
    it.each([
      ['zero', { tickets: 0 }],
      ['negative', { tickets: -1 }],
      ['fractional', { tickets: 1.5 }],
      ['a string', { tickets: '2' }],
      ['null', { tickets: null }],
      ['missing', {}],
      ['beyond a 32-bit integer', { tickets: 2_147_483_648 }],
    ])('rejects tickets that are %s with 400 and changes nothing', async (_label, body) => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 10 });

      const response = await book(user, event.id, body);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toMatch(/tickets/);
      expect(await seatsOf(event.id)).toBe(10);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('rejects a malformed event id with 400', async () => {
      const user = await createUser();

      const response = await book(user, 'not-a-uuid', { tickets: 1 });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  it('returns 404 EVENT_NOT_FOUND for an unknown event and records nothing', async () => {
    const user = await createUser();

    const response = await book(user, UNKNOWN_ID, { tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'EVENT_NOT_FOUND', message: 'Event not found' },
    });
    expect(await prisma.booking.count()).toBe(0);
  });

  describe('seat availability', () => {
    it('rejects more tickets than seats left with 400 NOT_ENOUGH_SEATS and changes nothing', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 3 });

      const response = await book(user, event.id, { tickets: 4 });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('NOT_ENOUGH_SEATS');
      expect(response.body.error.message).toMatch(/3 seats? left/);
      expect(await seatsOf(event.id)).toBe(3);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('allows booking exactly the seats that are left', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 3 });

      const response = await book(user, event.id, { tickets: 3 });

      expect(response.status).toBe(201);
      expect(await seatsOf(event.id)).toBe(0);
    });

    it('refuses any booking once the event is sold out', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 0 });

      const response = await book(user, event.id, { tickets: 1 });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('NOT_ENOUGH_SEATS');
      expect(await seatsOf(event.id)).toBe(0);
    });
  });

  describe('events that have started', () => {
    it('rejects a booking with 409 EVENT_ALREADY_STARTED and changes nothing', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(-1), seatsAvailable: 10 });

      const response = await book(user, event.id, { tickets: 1 });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: { code: 'EVENT_ALREADY_STARTED', message: 'This event has already started' },
      });
      expect(await seatsOf(event.id)).toBe(10);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('reports a started, sold-out event as started: that is the lasting reason', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(-1), seatsAvailable: 0 });

      const response = await book(user, event.id, { tickets: 1 });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });
  });
});
