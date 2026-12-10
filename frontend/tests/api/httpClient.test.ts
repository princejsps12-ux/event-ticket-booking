import { http, HttpResponse } from 'msw';
import { ApiError } from '@/api/ApiError';
import { createHttpClient, type HttpClientConfig } from '@/api/httpClient';
import { server } from '../msw/server';

const BASE = 'http://api.test';

function makeClient(overrides: Partial<HttpClientConfig> = {}) {
  const onUnauthorized = vi.fn();
  const client = createHttpClient({
    baseUrl: BASE,
    getToken: () => null,
    onUnauthorized,
    ...overrides,
  });
  return { client, onUnauthorized };
}

async function failureOf(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

describe('createHttpClient', () => {
  it('runs in the pinned timezone', () => {
    expect(new Date('2027-03-13T18:30:00Z').getDate()).toBe(14);
  });

  it('GETs JSON from the base URL', async () => {
    server.use(http.get(`${BASE}/api/things`, () => HttpResponse.json([{ id: 1 }])));
    const { client } = makeClient();
    await expect(client.get('/api/things')).resolves.toEqual([{ id: 1 }]);
  });

  it('tolerates a trailing slash on the base URL', async () => {
    server.use(http.get(`${BASE}/api/things`, () => HttpResponse.json({ ok: true })));
    const { client } = makeClient({ baseUrl: `${BASE}/` });
    await expect(client.get('/api/things')).resolves.toEqual({ ok: true });
  });

  it('sends the bearer token when there is one', async () => {
    let seen: string | null = null;
    server.use(
      http.get(`${BASE}/api/things`, ({ request }) => {
        seen = request.headers.get('authorization');
        return HttpResponse.json({});
      }),
    );
    await makeClient({ getToken: () => 'abc.def.ghi' }).client.get('/api/things');
    expect(seen).toBe('Bearer abc.def.ghi');
  });

  it('sends no Authorization header when logged out', async () => {
    let seen: string | null = 'unset';
    server.use(
      http.get(`${BASE}/api/things`, ({ request }) => {
        seen = request.headers.get('authorization');
        return HttpResponse.json({});
      }),
    );
    await makeClient().client.get('/api/things');
    expect(seen).toBeNull();
  });

  it('adds query params and skips undefined ones', async () => {
    let url = '';
    server.use(
      http.get(`${BASE}/api/things`, ({ request }) => {
        url = request.url;
        return HttpResponse.json([]);
      }),
    );
    await makeClient().client.get('/api/things', { name: 'rock fest', venue: undefined });
    expect(url).toBe(`${BASE}/api/things?name=rock+fest`);
  });

  it('POSTs a JSON body', async () => {
    let received: unknown;
    let contentType: string | null = null;
    server.use(
      http.post(`${BASE}/api/things`, async ({ request }) => {
        received = await request.json();
        contentType = request.headers.get('content-type');
        return HttpResponse.json({ id: 7 }, { status: 201 });
      }),
    );
    await expect(makeClient().client.post('/api/things', { tickets: 2 })).resolves.toEqual({
      id: 7,
    });
    expect(received).toEqual({ tickets: 2 });
    expect(contentType).toContain('application/json');
  });

  it('resolves undefined for a 204 with no body', async () => {
    server.use(http.post(`${BASE}/api/things`, () => new HttpResponse(null, { status: 204 })));
    await expect(makeClient().client.post('/api/things')).resolves.toBeUndefined();
  });

  it('turns the shared error format into an ApiError', async () => {
    server.use(
      http.post(`${BASE}/api/things`, () =>
        HttpResponse.json(
          { error: { code: 'NOT_ENOUGH_SEATS', message: 'Only 1 seat left' } },
          { status: 400 },
        ),
      ),
    );
    const error = await failureOf(makeClient().client.post('/api/things', {}));
    expect(error).toMatchObject({
      status: 400,
      code: 'NOT_ENOUGH_SEATS',
      message: 'Only 1 seat left',
    });
  });

  it('gives a generic ApiError when the error body is not in the shared format', async () => {
    server.use(
      http.get(
        `${BASE}/api/things`,
        () => new HttpResponse('<h1>Bad gateway</h1>', { status: 502 }),
      ),
    );
    const error = await failureOf(makeClient().client.get('/api/things'));
    expect(error).toMatchObject({
      status: 502,
      code: 'UNEXPECTED_RESPONSE',
      message: 'Something went wrong. Please try again.',
    });
  });

  it('turns a network failure into an ApiError the user can act on', async () => {
    server.use(http.get(`${BASE}/api/things`, () => HttpResponse.error()));
    const error = await failureOf(makeClient().client.get('/api/things'));
    expect(error).toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
      message: "Can't reach the server. Check your connection and try again.",
    });
  });

  describe('401 handling', () => {
    const unauthorized = () =>
      HttpResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } },
        { status: 401 },
      );

    it('tells the app once when a logged-in request is rejected, and still throws', async () => {
      server.use(http.get(`${BASE}/api/things`, unauthorized));
      const { client, onUnauthorized } = makeClient({ getToken: () => 'stale' });
      const error = await failureOf(client.get('/api/things'));
      expect(error.code).toBe('UNAUTHORIZED');
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });

    it('does not treat a 401 with no session as an expired session (a failed login)', async () => {
      server.use(http.get(`${BASE}/api/things`, unauthorized));
      const { client, onUnauthorized } = makeClient();
      await failureOf(client.get('/api/things'));
      expect(onUnauthorized).not.toHaveBeenCalled();
    });

    it('does not fire for other client errors such as 403', async () => {
      server.use(
        http.get(`${BASE}/api/things`, () =>
          HttpResponse.json({ error: { code: 'FORBIDDEN', message: 'No' } }, { status: 403 }),
        ),
      );
      const { client, onUnauthorized } = makeClient({ getToken: () => 'valid' });
      await failureOf(client.get('/api/things'));
      expect(onUnauthorized).not.toHaveBeenCalled();
    });
  });

  it('PUTs a JSON body with the bearer token and returns the updated resource', async () => {
    let seen: { auth: string | null; type: string | null; body: unknown } | null = null;
    server.use(
      http.put(`${BASE}/api/things/1`, async ({ request }) => {
        seen = {
          auth: request.headers.get('authorization'),
          type: request.headers.get('content-type'),
          body: await request.json(),
        };
        return HttpResponse.json({ id: 1, name: 'new' });
      }),
    );
    const { client } = makeClient({ getToken: () => 'abc.def.ghi' });
    await expect(client.put('/api/things/1', { name: 'new' })).resolves.toEqual({
      id: 1,
      name: 'new',
    });
    expect(seen).toEqual({
      auth: 'Bearer abc.def.ghi',
      type: 'application/json',
      body: { name: 'new' },
    });
  });

  it('DELETEs and resolves to undefined on 204', async () => {
    let method = '';
    server.use(
      http.delete(`${BASE}/api/things/1`, ({ request }) => {
        method = request.method;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(makeClient().client.delete('/api/things/1')).resolves.toBeUndefined();
    expect(method).toBe('DELETE');
  });

  it('turns a failed DELETE into an ApiError with the server message', async () => {
    server.use(
      http.delete(`${BASE}/api/things/1`, () =>
        HttpResponse.json(
          { error: { code: 'EVENT_HAS_BOOKINGS', message: 'Has bookings' } },
          { status: 409 },
        ),
      ),
    );
    const error = await failureOf(makeClient().client.delete('/api/things/1'));
    expect(error).toMatchObject({
      status: 409,
      code: 'EVENT_HAS_BOOKINGS',
      message: 'Has bookings',
    });
  });
});
