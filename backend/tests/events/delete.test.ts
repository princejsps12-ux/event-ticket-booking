import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, resetDb } from '../helpers/db';

const UNKNOWN_ID = '3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f';

describe('DELETE /api/events/:id', () => {
  const app = createApp();

  beforeEach(resetDb);

  const remove = (id: string) =>
    request(app).delete(`/api/events/${id}`).set('Authorization', bearer('ADMIN'));

  it('deletes the event and answers 204 with no body', async () => {
    const event = await createEvent({ code: 'GONE' });
    await createEvent({ code: 'STAYS' });

    const response = await remove(event.id);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
    expect(await prisma.event.count()).toBe(1);
  });

  it('returns 404 EVENT_NOT_FOUND for an unknown id', async () => {
    const response = await remove(UNKNOWN_ID);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'EVENT_NOT_FOUND', message: 'Event not found' },
    });
  });

  it('returns 404 when the same event is deleted twice', async () => {
    const event = await createEvent();

    expect((await remove(event.id)).status).toBe(204);
    expect((await remove(event.id)).status).toBe(404);
  });

  it('rejects a malformed id with 400', async () => {
    const response = await remove('not-a-uuid');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
