import request from 'supertest';
import { createApp } from '../../src/app';
import { bearerFor } from '../helpers/auth';
import { createBooking, createEvent, createUser, daysFromNow, resetDb } from '../helpers/db';

describe('GET /api/bookings/me', () => {
  const app = createApp();

  beforeEach(resetDb);

  const listFor = (user: Awaited<ReturnType<typeof createUser>>) =>
    request(app).get('/api/bookings/me').set('Authorization', bearerFor(user));

  it('requires login', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns an empty list when the user has no bookings', async () => {
    const user = await createUser();

    const response = await listFor(user);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('returns each booking with the name, venue and dateTime of its event', async () => {
    const user = await createUser();
    const dateTime = daysFromNow(10);
    const event = await createEvent({
      name: 'Jazz Night',
      venue: 'Blue Hall',
      dateTime,
      ticketPrice: '25.50',
    });
    const booking = await createBooking({ user, event, tickets: 2 });

    const response = await listFor(user);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        id: booking.id,
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        unitPrice: '25.50',
        totalPrice: '51.00',
        status: 'CONFIRMED',
        bookedAt: booking.bookedAt.toISOString(),
        cancelledAt: null,
        event: { name: 'Jazz Night', venue: 'Blue Hall', dateTime: dateTime.toISOString() },
      },
    ]);
  });

  it("returns only the logged-in user's bookings", async () => {
    const me = await createUser({ email: 'me@example.com' });
    const other = await createUser({ email: 'other@example.com' });
    const event = await createEvent();
    const mine = await createBooking({ user: me, event });
    await createBooking({ user: other, event });

    const response = await listFor(me);

    expect(response.body.map((b: { id: string }) => b.id)).toEqual([mine.id]);
  });

  it('lists the newest booking first, whatever order they were inserted in', async () => {
    const user = await createUser();
    const event = await createEvent();
    const oldest = await createBooking({ user, event, bookedAt: new Date('2027-01-01T10:00:00Z') });
    const newest = await createBooking({ user, event, bookedAt: new Date('2027-03-01T10:00:00Z') });
    const middle = await createBooking({ user, event, bookedAt: new Date('2027-02-01T10:00:00Z') });

    const response = await listFor(user);

    expect(response.body.map((b: { id: string }) => b.id)).toEqual([
      newest.id,
      middle.id,
      oldest.id,
    ]);
  });

  it('includes cancelled bookings, marked as such', async () => {
    const user = await createUser();
    const event = await createEvent();
    const cancelledAt = new Date('2027-01-02T10:00:00Z');
    await createBooking({ user, event, status: 'CANCELLED', cancelledAt });

    const response = await listFor(user);

    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      status: 'CANCELLED',
      cancelledAt: cancelledAt.toISOString(),
    });
  });
});
