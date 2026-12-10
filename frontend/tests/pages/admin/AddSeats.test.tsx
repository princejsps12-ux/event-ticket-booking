import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../msw/server';
import { cardFor, mockSearch, renderAdmin } from '../../helpers/admin';
import { makeEvent } from '../../helpers/fixtures';
import { API } from '../../helpers/renderApp';

describe('adding seats', () => {
  it('has a small form on each event, scoped to that event', async () => {
    mockSearch([[makeEvent({ name: 'Rock Night' }), makeEvent({ name: 'Jazz Night' })]]);
    await renderAdmin('Rock Night');

    for (const name of ['Rock Night', 'Jazz Night']) {
      const card = cardFor(name);
      expect(card.getByLabelText('Seats to add')).toBeInTheDocument();
      expect(card.getByRole('button', { name: 'Add seats' })).toBeInTheDocument();
    }
  });

  it('explains a bad count next to the field and sends nothing', async () => {
    mockSearch([[makeEvent({ name: 'Rock Night' })]]);
    let requests = 0;
    server.use(
      http.post(`${API}/api/events/:id/add-seats`, () => {
        requests += 1;
        return HttpResponse.json({});
      }),
    );
    await renderAdmin('Rock Night');
    const user = userEvent.setup();
    const card = cardFor('Rock Night');

    await user.click(card.getByRole('button', { name: 'Add seats' }));
    expect(card.getByLabelText('Seats to add')).toHaveAccessibleDescription(
      'Enter how many seats to add',
    );
    expect(card.getByLabelText('Seats to add')).toHaveFocus();

    await user.type(card.getByLabelText('Seats to add'), '0');
    await user.click(card.getByRole('button', { name: 'Add seats' }));
    expect(card.getByLabelText('Seats to add')).toHaveAccessibleDescription('Add at least 1 seat');

    await user.clear(card.getByLabelText('Seats to add'));
    await user.type(card.getByLabelText('Seats to add'), '2.5');
    await user.click(card.getByRole('button', { name: 'Add seats' }));
    expect(card.getByLabelText('Seats to add')).toHaveAccessibleDescription(
      'Seats must be a whole number',
    );
    expect(requests).toBe(0);
  });

  it('adds the seats to that event, refreshes its count and clears the field', async () => {
    const rock = makeEvent({ id: 'rock', name: 'Rock Night', seatsAvailable: 12 });
    const jazz = makeEvent({ id: 'jazz', name: 'Jazz Night', seatsAvailable: 5 });
    mockSearch([
      [rock, jazz],
      [{ ...rock, seatsAvailable: 62 }, jazz],
    ]);
    let body: unknown;
    let target = '';
    server.use(
      http.post(`${API}/api/events/:id/add-seats`, async ({ request, params }) => {
        body = await request.json();
        target = String(params.id);
        return HttpResponse.json({ ...rock, seatsAvailable: 62 });
      }),
    );
    await renderAdmin('Rock Night');
    const user = userEvent.setup();
    const card = cardFor('Rock Night');

    await user.type(card.getByLabelText('Seats to add'), '50');
    await user.click(card.getByRole('button', { name: 'Add seats' }));

    expect(await cardFor('Rock Night').findByText('62 seats left')).toBeInTheDocument();
    expect(target).toBe('rock');
    expect(body).toEqual({ seats: 50 });
    expect(cardFor('Rock Night').getByLabelText('Seats to add')).toHaveValue('');
    expect(cardFor('Rock Night').getByRole('status')).toHaveTextContent('Added 50 seats');
    expect(cardFor('Jazz Night').getByText('5 seats left')).toBeInTheDocument();
  });

  it('says "1 seat" in the singular', async () => {
    const rock = makeEvent({ name: 'Rock Night' });
    mockSearch([[rock]]);
    server.use(http.post(`${API}/api/events/:id/add-seats`, () => HttpResponse.json(rock)));
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.type(cardFor('Rock Night').getByLabelText('Seats to add'), '1');
    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Add seats' }));

    expect(await cardFor('Rock Night').findByRole('status')).toHaveTextContent('Added 1 seat');
  });

  it('shows the server error on that event and keeps the typed count', async () => {
    mockSearch([[makeEvent({ name: 'Rock Night' })]]);
    server.use(
      http.post(`${API}/api/events/:id/add-seats`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message:
                'seats: adding this many would exceed the maximum of 2147483647 seats per event',
            },
          },
          { status: 400 },
        ),
      ),
    );
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.type(cardFor('Rock Night').getByLabelText('Seats to add'), '5');
    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Add seats' }));

    expect(await cardFor('Rock Night').findByRole('alert')).toHaveTextContent(
      'adding this many would exceed the maximum',
    );
    expect(cardFor('Rock Night').getByLabelText('Seats to add')).toHaveValue('5');
  });

  it('cannot be submitted twice while the request is on its way', async () => {
    mockSearch([[makeEvent({ name: 'Rock Night' })]]);
    let requests = 0;
    server.use(
      http.post(`${API}/api/events/:id/add-seats`, async () => {
        requests += 1;
        await new Promise((resolve) => setTimeout(resolve, 100));
        return HttpResponse.json(makeEvent());
      }),
    );
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.type(cardFor('Rock Night').getByLabelText('Seats to add'), '5');
    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Add seats' }));

    expect(cardFor('Rock Night').getByRole('button', { name: 'Adding…' })).toBeDisabled();
    await cardFor('Rock Night').findByRole('status');
    expect(requests).toBe(1);
  });
});
