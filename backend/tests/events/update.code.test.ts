import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, resetDb } from '../helpers/db';

describe('PUT /api/events/:id changing the code', () => {
  const app = createApp();

  beforeEach(resetDb);

  const put = (id: string, body: object) =>
    request(app).put(`/api/events/${id}`).set('Authorization', bearer('ADMIN')).send(body);

  it('returns 409 EVENT_CODE_EXISTS when another event already has that code', async () => {
    await createEvent({ code: 'TAKEN' });
    const event = await createEvent({ code: 'MINE' });

    const response = await put(event.id, { code: 'TAKEN' });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: { code: 'EVENT_CODE_EXISTS', message: 'An event with code "TAKEN" already exists' },
    });
    expect((await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).code).toBe('MINE');
  });

  it('compares the normalized code, so case and padding cannot sneak a duplicate in', async () => {
    await createEvent({ code: 'TAKEN' });
    const event = await createEvent({ code: 'MINE' });

    const response = await put(event.id, { code: '  taken ' });

    expect(response.status).toBe(409);
  });

  it('stores a new code trimmed and uppercased', async () => {
    const event = await createEvent({ code: 'MINE' });

    const response = await put(event.id, { code: ' fresh-1 ' });

    expect(response.status).toBe(200);
    expect(response.body.code).toBe('FRESH-1');
  });

  it('allows an event to keep its own code', async () => {
    const event = await createEvent({ code: 'MINE' });

    const response = await put(event.id, { code: 'mine', name: 'Renamed' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ code: 'MINE', name: 'Renamed' });
  });
});
