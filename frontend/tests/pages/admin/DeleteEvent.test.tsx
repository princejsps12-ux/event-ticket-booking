import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../msw/server';
import { cardFor, mockSearch, renderAdmin } from '../../helpers/admin';
import { makeEvent } from '../../helpers/fixtures';
import { API } from '../../helpers/renderApp';

describe('deleting an event', () => {
  it('asks first, naming the event, and sends nothing until confirmed', async () => {
    const event = makeEvent({ name: 'Rock Night' });
    mockSearch([[event]]);
    let deletes = 0;
    server.use(
      http.delete(`${API}/api/events/${event.id}`, () => {
        deletes += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Delete' }));

    const dialog = screen.getByRole('dialog', { name: 'Delete this event?' });
    expect(dialog).toHaveTextContent('Rock Night');
    expect(deletes).toBe(0);

    await user.click(within(dialog).getByRole('button', { name: 'Keep event' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(deletes).toBe(0);
    expect(cardFor('Rock Night').getByRole('button', { name: 'Delete' })).toHaveFocus();
  });

  it('closes on Escape without deleting', async () => {
    const event = makeEvent({ name: 'Rock Night' });
    mockSearch([[event]]);
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Delete' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
  });

  it('deletes the right event, refreshes the list and says what happened', async () => {
    const rock = makeEvent({ name: 'Rock Night' });
    const jazz = makeEvent({ name: 'Jazz Night' });
    mockSearch([[rock, jazz], [rock]]);
    const deleted: string[] = [];
    server.use(
      http.delete(`${API}/api/events/:id`, ({ params }) => {
        deleted.push(String(params.id));
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await renderAdmin('Jazz Night');
    const user = userEvent.setup();

    await user.click(cardFor('Jazz Night').getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete it' }));

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Jazz Night' })).not.toBeInTheDocument(),
    );
    expect(deleted).toEqual([jazz.id]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('Deleted “Jazz Night”')).toHaveAttribute('role', 'status');
  });

  it('moves focus to the page heading once the event, and the button that had focus, are gone', async () => {
    const rock = makeEvent({ name: 'Rock Night' });
    mockSearch([[rock], []]);
    server.use(
      http.delete(`${API}/api/events/${rock.id}`, () => new HttpResponse(null, { status: 204 })),
    );
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete it' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Manage events' })).toHaveFocus(),
    );
  });

  it('explains clearly that an event with bookings cannot be deleted, and keeps it', async () => {
    const event = makeEvent({ name: 'Rock Night' });
    mockSearch([[event]]);
    server.use(
      http.delete(`${API}/api/events/${event.id}`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_HAS_BOOKINGS',
              message:
                'This event has bookings, cancelled ones included, so it cannot be deleted: booking history is kept',
            },
          },
          { status: 409 },
        ),
      ),
    );
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete it' }));

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'This event has bookings, cancelled ones included, so it cannot be deleted',
    );
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.queryByText('Deleted “Rock Night”')).not.toBeInTheDocument();
  });

  it('forgets an old error when the dialog is opened again', async () => {
    const event = makeEvent({ name: 'Rock Night' });
    mockSearch([[event]]);
    server.use(
      http.delete(`${API}/api/events/${event.id}`, () =>
        HttpResponse.json(
          { error: { code: 'EVENT_HAS_BOOKINGS', message: 'Has bookings' } },
          { status: 409 },
        ),
      ),
    );
    await renderAdmin('Rock Night');
    const user = userEvent.setup();

    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete it' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Keep event' }));
    await user.click(cardFor('Rock Night').getByRole('button', { name: 'Delete' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
