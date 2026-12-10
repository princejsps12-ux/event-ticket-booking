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

describe('POST /api/events validation', () => {
  const app = createApp();

  beforeEach(resetDb);

  const post = (body: unknown) =>
    request(app)
      .post('/api/events')
      .set('Authorization', bearer('ADMIN'))
      .send(body as object);

  describe('rejects with 400 VALIDATION_ERROR naming the field', () => {
    const invalid: Array<[string, string, unknown]> = [
      ['code is blank', 'code', '   '],
      ['name is blank', 'name', ''],
      ['venue is blank', 'venue', ' '],
      ['category is unknown', 'category', 'MOVIE'],
      ['category is lowercase', 'category', 'concert'],
      ['dateTime is not a date', 'dateTime', 'next friday'],
      ['dateTime is an impossible date', 'dateTime', '2027-13-45T10:00:00Z'],
      ['dateTime has no time part', 'dateTime', '2027-03-01'],
      ['ticketPrice is zero', 'ticketPrice', 0],
      ['ticketPrice is negative', 'ticketPrice', -5],
      ['ticketPrice is a string', 'ticketPrice', '49.99'],
      ['ticketPrice has more than two decimals', 'ticketPrice', 49.999],
      ['ticketPrice is too large for the column', 'ticketPrice', 100000000],
      ['seatsAvailable is negative', 'seatsAvailable', -1],
      ['seatsAvailable is fractional', 'seatsAvailable', 1.5],
      ['seatsAvailable is a string', 'seatsAvailable', '10'],
      ['seatsAvailable exceeds the integer column', 'seatsAvailable', 3_000_000_000],
    ];

    it.each(invalid)('when %s', async (_label, field, value) => {
      const response = await post({ ...validBody(), [field]: value });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain(field);
      expect(await prisma.event.count()).toBe(0);
    });

    it.each(['code', 'name', 'venue', 'category', 'dateTime', 'ticketPrice', 'seatsAvailable'])(
      'when %s is missing',
      async (field) => {
        const body: Record<string, unknown> = validBody();
        delete body[field];

        const response = await post(body);

        expect(response.status).toBe(400);
        expect(response.body.error.message).toContain(field);
      },
    );
  });

  describe('accepts the boundary values', () => {
    it('allows zero seats and the smallest price', async () => {
      const response = await post({ ...validBody(), seatsAvailable: 0, ticketPrice: 0.01 });

      expect(response.status).toBe(201);
      expect(response.body.seatsAvailable).toBe(0);
      expect(response.body.ticketPrice).toBe('0.01');
    });

    it('allows a date with a UTC offset and stores the same instant', async () => {
      const response = await post({ ...validBody(), dateTime: '2099-06-01T20:00:00+02:00' });

      expect(response.status).toBe(201);
      expect(response.body.dateTime).toBe('2099-06-01T18:00:00.000Z');
    });
  });
});
