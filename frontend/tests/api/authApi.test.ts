import { http, HttpResponse } from 'msw';
import { ApiError } from '@/api/ApiError';
import { createAuthApi } from '@/api/authApi';
import { createHttpClient } from '@/api/httpClient';
import { server } from '../msw/server';

const BASE = 'http://api.test';
const api = createAuthApi(
  createHttpClient({ baseUrl: BASE, getToken: () => null, onUnauthorized: vi.fn() }),
);

describe('authApi', () => {
  it('login POSTs the credentials and returns the token', async () => {
    let body: unknown;
    server.use(
      http.post(`${BASE}/api/auth/login`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ token: 'jwt.token.here' });
      }),
    );
    await expect(api.login({ email: 'a@b.co', password: 'secret123' })).resolves.toEqual({
      token: 'jwt.token.here',
    });
    expect(body).toEqual({ email: 'a@b.co', password: 'secret123' });
  });

  it("login surfaces the server's message on bad credentials", async () => {
    server.use(
      http.post(`${BASE}/api/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
          { status: 401 },
        ),
      ),
    );
    await expect(api.login({ email: 'a@b.co', password: 'nope' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password',
    });
    await expect(api.login({ email: 'a@b.co', password: 'nope' })).rejects.toBeInstanceOf(ApiError);
  });

  it('register POSTs name, email and password and returns the new user', async () => {
    let body: unknown;
    const user = { id: 'u1', name: 'Ada', email: 'a@b.co', role: 'USER', createdAt: '2027-01-01' };
    server.use(
      http.post(`${BASE}/api/auth/register`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(user, { status: 201 });
      }),
    );
    await expect(
      api.register({ name: 'Ada', email: 'a@b.co', password: 'secret123' }),
    ).resolves.toEqual(user);
    expect(body).toEqual({ name: 'Ada', email: 'a@b.co', password: 'secret123' });
  });
});
