import request from 'supertest';
import { createApp } from '../../src/app';
import { MAX_SEATS } from '../../src/domain/event';
import { prisma } from '../../src/lib/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, resetDb } from '../helpers/db';

const UNKNOWN_ID = '3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f';

describe('POST /api/events/:id/add-seats', () => {
  const app = createApp();

  beforeEach(resetDb);

  const addSeats = (id: string, body: unknown) =>
    request(app)
      .post(`/api/events/${id}/add-seats`)
      .set('Authorization', bearer('ADMIN'))
      .send(body as object);

  const seatsOf = async (id: string) =>
    (await prisma.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  it('adds to the current count and returns the updated event', async () => {
    const event = await createEvent({ code: 'CON-1', seatsAvailable: 100 });

    const response = await addSeats(event.id, { seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: event.id, code: 'CON-1', seatsAvailable: 150 });
    expect(await seatsOf(event.id)).toBe(150);
  });

  it('works on a sold-out event (0 seats)', async () => {
    const event = await createEvent({ seatsAvailable: 0 });

    const response = await addSeats(event.id, { seats: 1 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(1);
  });

  it('loses no update when requests arrive at the same time', async () => {
    const event = await createEvent({ seatsAvailable: 100 });

    await Promise.all(Array.from({ length: 10 }, () => addSeats(event.id, { seats: 5 })));

    expect(await seatsOf(event.id)).toBe(150);
  });

  it('returns 404 EVENT_NOT_FOUND for an unknown id', async () => {
    const response = await addSeats(UNKNOWN_ID, { seats: 5 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('rejects a malformed id with 400', async () => {
    const response = await addSeats('not-a-uuid', { seats: 5 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  describe('rejects with 400 and changes nothing when seats is', () => {
    it.each([0, -5, 1.5, '10', null, MAX_SEATS + 1])('%p', async (seats) => {
      const event = await createEvent({ seatsAvailable: 100 });

      const response = await addSeats(event.id, { seats });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('seats');
      expect(await seatsOf(event.id)).toBe(100);
    });

    it('missing', async () => {
      const event = await createEvent({ seatsAvailable: 100 });

      const response = await addSeats(event.id, {});

      expect(response.status).toBe(400);
      expect(response.body.error.message).toContain('seats');
    });
  });

  it('returns 400 instead of overflowing when the total would exceed the maximum', async () => {
    const event = await createEvent({ seatsAvailable: MAX_SEATS - 5 });

    const response = await addSeats(event.id, { seats: 10 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toContain('seats');
    expect(await seatsOf(event.id)).toBe(MAX_SEATS - 5);
  });
});
