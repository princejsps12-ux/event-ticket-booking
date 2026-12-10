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
