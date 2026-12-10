import { http, HttpResponse } from 'msw';
import { createBookingsApi } from '@/api/bookingsApi';
import { createHttpClient } from '@/api/httpClient';
import { server } from '../msw/server';

const BASE = 'http://api.test';
const api = createBookingsApi(
  createHttpClient({ baseUrl: BASE, getToken: () => 'token', onUnauthorized: vi.fn() }),
);

describe('bookingsApi.book', () => {
  it('POSTs the ticket count to the event and returns the booking', async () => {
    let body: unknown;
    const booking = { id: 'b1', eventId: 'e1', tickets: 3, totalPrice: '149.97' };
    server.use(
      http.post(`${BASE}/api/events/e1/book`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(booking, { status: 201 });
      }),
    );
    await expect(api.book('e1', 3)).resolves.toEqual(booking);
    expect(body).toEqual({ tickets: 3 });
  });

  it('surfaces the server error, for example when someone took the last seats', async () => {
    server.use(
      http.post(`${BASE}/api/events/e1/book`, () =>
        HttpResponse.json(
          { error: { code: 'NOT_ENOUGH_SEATS', message: 'Only 1 seat left' } },
          { status: 400 },
        ),
      ),
    );
    await expect(api.book('e1', 3)).rejects.toMatchObject({
      status: 400,
      code: 'NOT_ENOUGH_SEATS',
      message: 'Only 1 seat left',
    });
  });
});

describe('bookingsApi.listMine', () => {
  it("GETs the signed-in user's bookings", async () => {
    const bookings = [{ id: 'b2' }, { id: 'b1' }];
    server.use(http.get(`${BASE}/api/bookings/me`, () => HttpResponse.json(bookings)));
    await expect(api.listMine()).resolves.toEqual(bookings);
  });
});

describe('bookingsApi.cancel', () => {
  it("POSTs to the booking's cancel endpoint and returns the cancelled booking", async () => {
    let method = '';
    const cancelled = { id: 'b1', status: 'CANCELLED' };
    server.use(
      http.post(`${BASE}/api/bookings/b1/cancel`, ({ request }) => {
        method = request.method;
        return HttpResponse.json(cancelled);
      }),
    );
    await expect(api.cancel('b1')).resolves.toEqual(cancelled);
    expect(method).toBe('POST');
  });

  it('surfaces the server error, for example an already cancelled booking', async () => {
    server.use(
      http.post(`${BASE}/api/bookings/b1/cancel`, () =>
        HttpResponse.json(
          { error: { code: 'BOOKING_ALREADY_CANCELLED', message: 'Already cancelled' } },
          { status: 409 },
        ),
      ),
    );
    await expect(api.cancel('b1')).rejects.toMatchObject({
      status: 409,
      code: 'BOOKING_ALREADY_CANCELLED',
      message: 'Already cancelled',
    });
  });
});
