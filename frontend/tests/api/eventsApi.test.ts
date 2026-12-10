import { http, HttpResponse } from 'msw';
import { createEventsApi, EMPTY_FILTERS, toSearchParams } from '@/api/eventsApi';
import { createHttpClient } from '@/api/httpClient';
import { server } from '../msw/server';

describe('toSearchParams', () => {
  it('sends nothing when no filter is set', () => {
    expect(toSearchParams(EMPTY_FILTERS)).toEqual({});
    expect(toSearchParams({})).toEqual({});
  });

  it('maps text, category and price filters to the backend names', () => {
    expect(
      toSearchParams({
        name: 'rock',
        venue: 'Arena',
        category: 'CONCERT',
        minPrice: '100',
        maxPrice: '2500.50',
      }),
    ).toEqual({
      name: 'rock',
      venue: 'Arena',
      category: 'CONCERT',
      minPrice: '100',
      maxPrice: '2500.50',
    });
  });

  it('drops blank values and trims the rest', () => {
    expect(toSearchParams({ name: '   ', venue: '  Hall ', minPrice: ' ' })).toEqual({
      venue: 'Hall',
    });
  });

  it('passes prices through as the text typed, never via a number', () => {
    expect(toSearchParams({ minPrice: '49.90' })).toEqual({ minPrice: '49.90' });
  });

  it('turns local calendar days into exact instants: start of the day, end of the day', () => {
    // The pinned test timezone is IST (UTC+5:30), so the local day starts at 18:30Z the day before.
    expect(toSearchParams({ dateFrom: '2027-03-14', dateTo: '2027-03-14' })).toEqual({
      dateFrom: '2027-03-13T18:30:00.000Z',
      dateTo: '2027-03-14T18:29:59.999Z',
    });
  });

  it('ignores a date that is not a real day', () => {
    expect(toSearchParams({ dateFrom: '2027-13-45', dateTo: 'soon' })).toEqual({});
  });
});

describe('eventsApi.search', () => {
  const BASE = 'http://api.test';
  const api = createEventsApi(
    createHttpClient({ baseUrl: BASE, getToken: () => 'token', onUnauthorized: vi.fn() }),
  );

  it('calls GET /api/events/search with the mapped filters and returns the events', async () => {
    let url = '';
    server.use(
      http.get(`${BASE}/api/events/search`, ({ request }) => {
        url = request.url;
        return HttpResponse.json([{ id: 'e1', name: 'Rock Night' }]);
      }),
    );
    const events = await api.search({ name: 'rock', category: 'CONCERT', maxPrice: '500' });
    expect(events).toEqual([{ id: 'e1', name: 'Rock Night' }]);
    expect(url).toBe(`${BASE}/api/events/search?name=rock&category=CONCERT&maxPrice=500`);
  });

  it('with no filters asks for plain upcoming events', async () => {
    let url = '';
    server.use(
      http.get(`${BASE}/api/events/search`, ({ request }) => {
        url = request.url;
        return HttpResponse.json([]);
      }),
    );
    await api.search();
    expect(url).toBe(`${BASE}/api/events/search`);
  });
});

describe('eventsApi admin calls', () => {
  const BASE = 'http://api.test';
  const api = createEventsApi(
    createHttpClient({ baseUrl: BASE, getToken: () => 'token', onUnauthorized: vi.fn() }),
  );
  const input = {
    code: 'ROCK-1',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'CONCERT' as const,
    dateTime: '2027-03-13T18:30:00.000Z',
    ticketPrice: 49.99,
    seatsAvailable: 100,
  };

  it('create POSTs the event and returns the created one', async () => {
    let body: unknown;
    server.use(
      http.post(`${BASE}/api/events`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ id: 'e1', ...input }, { status: 201 });
      }),
    );
    await expect(api.create(input)).resolves.toMatchObject({ id: 'e1', code: 'ROCK-1' });
    expect(body).toEqual(input);
  });

  it('create surfaces a duplicate code from the server', async () => {
    server.use(
      http.post(`${BASE}/api/events`, () =>
        HttpResponse.json(
          { error: { code: 'EVENT_CODE_EXISTS', message: 'Code taken' } },
          { status: 409 },
        ),
      ),
    );
    await expect(api.create(input)).rejects.toMatchObject({ status: 409, message: 'Code taken' });
  });

  it('update PUTs only the changed fields to the event', async () => {
    let body: unknown;
    server.use(
      http.put(`${BASE}/api/events/e1`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ id: 'e1', name: 'New name' });
      }),
    );
    await expect(api.update('e1', { name: 'New name' })).resolves.toMatchObject({
      name: 'New name',
    });
    expect(body).toEqual({ name: 'New name' });
  });

  it('remove DELETEs the event', async () => {
    let method = '';
    server.use(
      http.delete(`${BASE}/api/events/e1`, ({ request }) => {
        method = request.method;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(api.remove('e1')).resolves.toBeUndefined();
    expect(method).toBe('DELETE');
  });

  it('remove surfaces the has-bookings conflict', async () => {
    server.use(
      http.delete(`${BASE}/api/events/e1`, () =>
        HttpResponse.json(
          { error: { code: 'EVENT_HAS_BOOKINGS', message: 'Has bookings' } },
          { status: 409 },
        ),
      ),
    );
    await expect(api.remove('e1')).rejects.toMatchObject({
      status: 409,
      code: 'EVENT_HAS_BOOKINGS',
    });
  });

  it('addSeats POSTs the number of seats and returns the updated event', async () => {
    let body: unknown;
    server.use(
      http.post(`${BASE}/api/events/e1/add-seats`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ id: 'e1', seatsAvailable: 150 });
      }),
    );
    await expect(api.addSeats('e1', 50)).resolves.toMatchObject({ seatsAvailable: 150 });
    expect(body).toEqual({ seats: 50 });
  });
});
