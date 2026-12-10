import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer } from '../helpers/auth';

type Method = 'get' | 'post' | 'put' | 'delete';

const ID = '3f1c2b0e-7a54-4c1b-9d3e-5a6b7c8d9e0f';

// Nothing under /api/events is public. Admin routes additionally need the ADMIN role.
const adminRoutes: Array<[Method, string]> = [
  ['post', '/api/events'],
  ['put', `/api/events/${ID}`],
  ['delete', `/api/events/${ID}`],
  ['post', `/api/events/${ID}/add-seats`],
];
const memberRoutes: Array<[Method, string]> = [
  ['get', '/api/events'],
  ['get', '/api/events/search'],
];

describe('events routes are protected', () => {
  const app = createApp();

  it.each([...memberRoutes, ...adminRoutes])(
    '%s %s without a token returns 401',
    async (method, path) => {
      const response = await request(app)[method](path);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    },
  );

  it.each(adminRoutes)('%s %s as a USER returns 403', async (method, path) => {
    const response = await request(app)[method](path).set('Authorization', bearer('USER'));

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });
});
