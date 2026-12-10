import request from 'supertest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer } from '../helpers/auth';
import { createEvent, resetDb } from '../helpers/db';

// Seats only go up through add-seats and only go down through bookings. If PUT could set the
// count, an admin could overwrite it and silently break the numbers once bookings exist.
describe('PUT /api/events/:id never touches seatsAvailable', () => {
  const app = createApp();

  beforeEach(resetDb);

  const put = (id: string, body: object) =>
    request(app).put(`/api/events/${id}`).set('Authorization', bearer('ADMIN')).send(body);

  it.each([50, 0, 100, -1, '50', null])(
    'rejects seatsAvailable=%p with 400 pointing to add-seats',
    async (value) => {
      const event = await createEvent({ seatsAvailable: 100 });

      const response = await put(event.id, { seatsAvailable: value });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('seatsAvailable');
      expect(response.body.error.message).toContain('add-seats');
      expect(
        (await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable,
      ).toBe(100);
    },
  );

  it('rejects the whole request, so no other field is changed either', async () => {
    const event = await createEvent({ name: 'Original', seatsAvailable: 100 });

    const response = await put(event.id, { name: 'Sneaky rename', seatsAvailable: 5 });

    expect(response.status).toBe(400);
    const stored = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(stored).toMatchObject({ name: 'Original', seatsAvailable: 100 });
  });
});
