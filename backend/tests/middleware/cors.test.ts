import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer } from '../helpers/auth';

const ALLOWED = 'http://frontend.test'; // CORS_ORIGIN in tests/setup-env.ts
const OTHER = 'http://evil.test';

// Only the configured frontend origin may call the API from a browser. Auth uses a bearer header
// (no cookies), so credentials are never allowed.
describe('CORS', () => {
  const app = createApp();

  describe('on an ordinary request', () => {
    it('lets the allowed origin read the response', async () => {
      const response = await request(app).get('/health').set('Origin', ALLOWED);

      expect(response.status).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBe(ALLOWED);
    });

    it('varies the response by Origin so caches never mix origins up', async () => {
      const response = await request(app).get('/health').set('Origin', ALLOWED);

      expect(response.headers.vary).toMatch(/Origin/i);
    });

    it('gives another origin no permission header', async () => {
      const response = await request(app).get('/health').set('Origin', OTHER);

      expect(response.status).toBe(200);
      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('adds nothing when the request has no Origin (curl, server to server)', async () => {
      const response = await request(app).get('/health');

      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('also lets the allowed origin read an error response, such as a 401', async () => {
      const response = await request(app).get('/api/events').set('Origin', ALLOWED);

      expect(response.status).toBe(401);
      expect(response.headers['access-control-allow-origin']).toBe(ALLOWED);
    });

    it('does not allow credentials', async () => {
      const response = await request(app).get('/health').set('Origin', ALLOWED);

      expect(response.headers['access-control-allow-credentials']).toBeUndefined();
    });
  });

  describe('on a preflight (OPTIONS) request', () => {
    const preflight = (origin: string) =>
      request(app)
        .options('/api/events')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'authorization,content-type');

    it('answers 204 for the allowed origin without asking for a login', async () => {
      const response = await preflight(ALLOWED);

      expect(response.status).toBe(204);
      expect(response.headers['access-control-allow-origin']).toBe(ALLOWED);
    });

    it('allows every method the API uses and the headers the frontend sends', async () => {
      const response = await preflight(ALLOWED);

      const methods = String(response.headers['access-control-allow-methods']);
      for (const method of ['GET', 'POST', 'PUT', 'DELETE']) expect(methods).toContain(method);
      const headers = String(response.headers['access-control-allow-headers']).toLowerCase();
      expect(headers).toContain('authorization');
      expect(headers).toContain('content-type');
    });

    it('lets the browser cache the answer for a while', async () => {
      const response = await preflight(ALLOWED);

      expect(Number(response.headers['access-control-max-age'])).toBeGreaterThan(0);
    });

    it('answers 204 with no permission headers for another origin', async () => {
      const response = await preflight(OTHER);

      expect(response.status).toBe(204);
      expect(response.headers['access-control-allow-origin']).toBeUndefined();
      expect(response.headers['access-control-allow-methods']).toBeUndefined();
    });
  });

  it('keeps the real endpoints protected for the allowed origin', async () => {
    const response = await request(app)
      .get('/api/events')
      .set('Origin', ALLOWED)
      .set('Authorization', bearer('USER'));

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(ALLOWED);
  });
});
