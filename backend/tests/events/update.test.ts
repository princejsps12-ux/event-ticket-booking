import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, daysFromNow, resetDb } from '../helpers/db';

const UNKNOWN_ID = '3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f';
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('PUT /api/events/:id', () => {
  const app = createApp();

  beforeEach(resetDb);

  const put = (id: string, body: object) =>
    request(app).put(`/api/events/${id}`).set('Authorization', bearer('ADMIN')).send(body);

  it('changes only the fields that were sent and returns the updated event', async () => {
    const event = await createEvent({
      code: 'CON-1',
      name: 'Old name',
      venue: 'Old venue',
      ticketPrice: '40.00',
      seatsAvailable: 80,
    });
    await pause(5);

    const response = await put(event.id, { name: 'New name', ticketPrice: 75.5 });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: event.id,
      code: 'CON-1',
      name: 'New name',
      venue: 'Old venue',
      category: 'CONCERT',
      dateTime: event.dateTime.toISOString(),
      ticketPrice: '75.50',
      seatsAvailable: 80,
      createdAt: event.createdAt.toISOString(),
      updatedAt: expect.any(String),
    });
    expect(new Date(response.body.updatedAt).getTime()).toBeGreaterThan(event.updatedAt.getTime());
  });

  it('can change every editable field at once and persists it', async () => {
    const event = await createEvent();
    const dateTime = daysFromNow(60);

    const response = await put(event.id, {
      code: 'NEW-1',
      name: 'Renamed',
      venue: 'New Hall',
      category: 'THEATRE',
      dateTime: dateTime.toISOString(),
      ticketPrice: 12.25,
    });

    expect(response.status).toBe(200);
    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored).toMatchObject({
      code: 'NEW-1',
      name: 'Renamed',
      venue: 'New Hall',
      category: 'THEATRE',
      dateTime,
    });
    expect(stored.ticketPrice.toString()).toBe('12.25');
  });

  it('returns 404 EVENT_NOT_FOUND for an unknown id', async () => {
    const response = await put(UNKNOWN_ID, { name: 'Whatever' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'EVENT_NOT_FOUND', message: 'Event not found' },
    });
  });
});
