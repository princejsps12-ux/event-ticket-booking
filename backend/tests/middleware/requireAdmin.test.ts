import express from 'express';
import request from 'supertest';
import { authenticate } from '../../src/middleware/authenticate';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requireAdmin } from '../../src/middleware/requireAdmin';
import { JwtTokenService } from '../../src/security/TokenService';

const tokens = new JwtTokenService(process.env.JWT_SECRET as string, '1h');

// A tiny admin-only route, built the way real routes will be: authenticate, then requireAdmin.
function buildApp() {
  const app = express();
  app.get('/admin-only', authenticate(tokens), requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  // Misconfigured on purpose: requireAdmin without authenticate in front of it.
  app.get('/misconfigured', requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('requireAdmin middleware', () => {
  it('lets an ADMIN through', async () => {
    const token = tokens.sign({ userId: 'admin-1', role: 'ADMIN' });

    const response = await request(buildApp())
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });

  it('returns 403 FORBIDDEN for a USER', async () => {
    const token = tokens.sign({ userId: 'user-1', role: 'USER' });

    const response = await request(buildApp())
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'Admin access required' },
    });
  });

  it('returns 401 (not 403) when there is no token at all', async () => {
    const response = await request(buildApp()).get('/admin-only');

    expect(response.status).toBe(401);
  });

  it('denies by default with 401 when no user was attached by authenticate', async () => {
    const response = await request(buildApp()).get('/misconfigured');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
