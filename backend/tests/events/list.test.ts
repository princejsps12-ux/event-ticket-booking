import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer } from '../helpers/auth';
import { createEvent, daysFromNow, resetDb } from '../helpers/db';

describe('GET /api/events', () => {
  const app = createApp();

  beforeEach(resetDb);

  const list = (role: 'USER' | 'ADMIN' = 'USER') =>
    request(app).get('/api/events').set('Authorization', bearer(role));

  it('returns only upcoming events, soonest first', async () => {
    await createEvent({ code: 'LATER', dateTime: daysFromNow(20) });
    await createEvent({ code: 'PAST', dateTime: daysFromNow(-1) });
    await createEvent({ code: 'SOON', dateTime: daysFromNow(2) });
    await createEvent({ code: 'MIDDLE', dateTime: daysFromNow(10) });

    const response = await list();

    expect(response.status).toBe(200);
    expect(response.body.map((event: { code: string }) => event.code)).toEqual([
      'SOON',
      'MIDDLE',
      'LATER',
    ]);
  });

  it('returns the full event shape, with the price as an exact string', async () => {
    const created = await createEvent({ code: 'CON-1', ticketPrice: '49.90', seatsAvailable: 7 });

    const response = await list();

    expect(response.body).toEqual([
      {
        id: created.id,
        code: 'CON-1',
        name: 'Test Event',
        venue: 'Test Arena',
        category: 'CONCERT',
        dateTime: created.dateTime.toISOString(),
        ticketPrice: '49.90',
        seatsAvailable: 7,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      },
    ]);
  });

  it('returns an empty array when there is nothing upcoming', async () => {
    await createEvent({ dateTime: daysFromNow(-5) });

    const response = await list();

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('is available to admins as well as users', async () => {
    expect((await list('ADMIN')).status).toBe(200);
  });
});
