import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, daysFromNow, resetDb } from '../helpers/db';

const bodyWithCode = (code: string) => ({
  code,
  name: 'Another Event',
  venue: 'Somewhere Else',
  category: 'SPORTS',
  dateTime: daysFromNow(10).toISOString(),
  ticketPrice: 20,
  seatsAvailable: 10,
});

describe('POST /api/events with a code that already exists', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDb();
    await createEvent({ code: 'CON-1' });
  });

  it('returns 409 EVENT_CODE_EXISTS with a clear message and creates nothing', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', bearer('ADMIN'))
      .send(bodyWithCode('CON-1'));

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: { code: 'EVENT_CODE_EXISTS', message: 'An event with code "CON-1" already exists' },
    });
    expect(await prisma.event.count()).toBe(1);
  });

  it('treats a differently cased or padded code as the same code', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', bearer('ADMIN'))
      .send(bodyWithCode(' con-1'));

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_CODE_EXISTS');
    expect(await prisma.event.count()).toBe(1);
  });
});
