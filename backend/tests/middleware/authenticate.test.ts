import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { authenticate } from '../../src/middleware/authenticate';
import { errorHandler } from '../../src/middleware/errorHandler';
import { JwtTokenService } from '../../src/security/TokenService';

const secret = process.env.JWT_SECRET as string;
const tokens = new JwtTokenService(secret, '1h');

// A tiny protected route that echoes whoever authenticate attached to the request.
function buildApp() {
  const app = express();
  app.get('/protected', authenticate(tokens), (req, res) => {
    res.json({ user: req.user });
  });
  app.use(errorHandler);
  return app;
}

describe('authenticate middleware', () => {
  it('lets a valid token through and exposes userId and role on req.user', async () => {
    const token = tokens.sign({ userId: 'user-1', role: 'ADMIN' });

    const response = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ user: { userId: 'user-1', role: 'ADMIN' } });
  });

  it('returns 401 when the Authorization header is missing', async () => {
    const response = await request(buildApp()).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    });
  });

  it.each([
    ['a non-Bearer scheme', 'Basic dXNlcjpwYXNz'],
    ['an empty Bearer token', 'Bearer '],
    ['a malformed token', 'Bearer not-a-jwt'],
  ])('returns 401 for %s', async (_label, header) => {
    const response = await request(buildApp()).get('/protected').set('Authorization', header);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 for a token signed with a different secret', async () => {
    const forged = jwt.sign({ userId: 'user-1', role: 'ADMIN' }, 'some-other-secret-entirely');

    const response = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${forged}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' },
    });
  });

  it('returns 401 for an expired token', async () => {
    const expired = jwt.sign({ userId: 'user-1', role: 'USER' }, secret, { expiresIn: -10 });

    const response = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${expired}`);

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid or expired token');
  });

  it('returns 401 for a correctly signed token with an unknown role', async () => {
    const odd = jwt.sign({ userId: 'user-1', role: 'SUPERUSER' }, secret);

    const response = await request(buildApp())
      .get('/protected')
      .set('Authorization', `Bearer ${odd}`);

    expect(response.status).toBe(401);
  });
});
