import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer } from '../helpers/auth';

// An unknown URL must answer in the same { error: { code, message } } shape as every other
// failure, not with Express's default HTML page.
describe('unknown routes', () => {
  const app = createApp();
  const notFound = { error: { code: 'ROUTE_NOT_FOUND', message: 'Route not found' } };

  it('answers 404 ROUTE_NOT_FOUND in the shared error format for an unknown path', async () => {
    const response = await request(app).get('/api/nope');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual(notFound);
  });

  it('does so for every method, including at the root', async () => {
    const response = await request(app).post('/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual(notFound);
  });

  it('does so under /api/events once the caller is logged in', async () => {
    const response = await request(app)
      .get('/api/events/a/b/c')
      .set('Authorization', bearer('USER'));

    expect(response.status).toBe(404);
    expect(response.body).toEqual(notFound);
  });

  it('still asks for a login first under /api/events: nothing there is public', async () => {
    const response = await request(app).get('/api/events/a/b/c');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
