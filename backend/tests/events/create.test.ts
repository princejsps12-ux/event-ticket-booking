import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer } from '../helpers/auth';
import { daysFromNow, resetDb } from '../helpers/db';

const validBody = () => ({
  code: 'CON-1',
  name: 'Summer Rock Night',
  venue: 'City Arena',
  category: 'CONCERT',
  dateTime: daysFromNow(30).toISOString(),
  ticketPrice: 49.99,
  seatsAvailable: 100,
});

describe('POST /api/events', () => {
  const app = createApp();

  beforeEach(resetDb);

  it('lets an admin create an event and returns 201 with the stored event', async () => {
    const body = validBody();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', bearer('ADMIN'))
      .send(body);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      code: 'CON-1',
      name: 'Summer Rock Night',
      venue: 'City Arena',
      category: 'CONCERT',
      dateTime: body.dateTime,
      // Money travels as an exact decimal string, never as a float.
      ticketPrice: '49.99',
      seatsAvailable: 100,
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
  });

  it('persists the event with an exact Decimal price', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', bearer('ADMIN'))
      .send(validBody());

    const stored = await prisma.event.findUniqueOrThrow({ where: { id: response.body.id } });
    expect(stored.ticketPrice.toString()).toBe('49.99');
    expect(stored.seatsAvailable).toBe(100);
  });

  it('trims and uppercases the code before saving', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', bearer('ADMIN'))
      .send({ ...validBody(), code: '  con-1 ' });

    expect(response.status).toBe(201);
    expect(response.body.code).toBe('CON-1');
    expect(await prisma.event.findUnique({ where: { code: 'CON-1' } })).not.toBeNull();
  });
});
