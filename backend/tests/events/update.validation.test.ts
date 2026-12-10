import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, resetDb } from '../helpers/db';

describe('PUT /api/events/:id validation', () => {
  const app = createApp();

  beforeEach(resetDb);

  const put = (id: string, body: unknown, role: 'ADMIN' | 'USER' = 'ADMIN') =>
    request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', bearer(role))
      .send(body as object);

  describe('applies the same field rules as creation, to whichever fields are sent', () => {
    const invalid: Array<[string, string, unknown]> = [
      ['code is blank', 'code', '  '],
      ['name is blank', 'name', ''],
      ['venue is blank', 'venue', ' '],
      ['category is unknown', 'category', 'MOVIE'],
      ['dateTime is not a date', 'dateTime', 'soon'],
      ['ticketPrice is zero', 'ticketPrice', 0],
      ['ticketPrice is negative', 'ticketPrice', -1],
      ['ticketPrice has more than two decimals', 'ticketPrice', 10.001],
      ['ticketPrice is a string', 'ticketPrice', '10'],
    ];

    it.each(invalid)('rejects with 400 when %s', async (_label, field, value) => {
      const event = await createEvent({
        name: 'Original',
        venue: 'Original',
        ticketPrice: '50.00',
      });

      const response = await put(event.id, { [field]: value });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain(field);
      const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(stored).toMatchObject({ name: 'Original', venue: 'Original', code: 'EVT-1' });
      expect(stored.ticketPrice.toString()).toBe('50');
    });
  });

  it.each([{}, { colour: 'blue' }])('rejects a body with nothing to update: %j', async (body) => {
    const event = await createEvent();

    const response = await put(event.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toContain('at least one');
  });

  it('rejects a malformed id with 400 instead of treating it as not found', async () => {
    const response = await put('not-a-uuid', { name: 'Whatever' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toContain('id');
  });

  it('still answers 403 to a USER before looking at the id or body', async () => {
    const response = await put('not-a-uuid', {}, 'USER');

    expect(response.status).toBe(403);
  });
});
