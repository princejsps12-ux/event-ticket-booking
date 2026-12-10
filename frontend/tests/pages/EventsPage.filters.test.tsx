import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { EventDto } from '@/api/types';
import { server } from '../msw/server';
import { makeEvent } from '../helpers/fixtures';
import { API, renderApp } from '../helpers/renderApp';
import { makeSessionToken } from '../helpers/token';

/** Records the query string of every search the page makes. */
function mockSearch(events: EventDto[] = [makeEvent({ name: 'Rock Night' })]) {
  const searches: string[] = [];
  server.use(
    http.get(`${API}/api/events/search`, ({ request }) => {
      searches.push(new URL(request.url).search);
      return HttpResponse.json(events);
    }),
  );
  return searches;
}

async function renderDashboard(route = '/') {
  renderApp({ route, token: makeSessionToken('USER') });
  await screen.findByRole('search');
}

const searchForm = () => screen.getByRole('search');

describe('EventsPage search and filters', () => {
  it('offers a labelled search form with every filter', async () => {
    mockSearch();
    await renderDashboard();

    const form = within(searchForm());
    for (const label of [
      'Name',
      'Venue',
      'Category',
      'From date',
      'To date',
      'Min price (₹)',
      'Max price (₹)',
    ]) {
      expect(form.getByLabelText(label)).toBeInTheDocument();
    }
    const options = within(form.getByLabelText('Category')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'All categories',
      'Concert',
      'Conference',
      'Sports',
      'Theatre',
    ]);
    expect(form.getByRole('button', { name: 'Search' })).toBeInTheDocument();
    expect(form.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('loads plain upcoming events first, without any filter', async () => {
    const searches = mockSearch();
    await renderDashboard();
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(searches).toEqual(['']);
  });

  it('searches with the filters as the backend names them', async () => {
    const searches = mockSearch();
    await renderDashboard();
    const user = userEvent.setup();
    const form = within(searchForm());

    await user.type(form.getByLabelText('Name'), 'rock');
    await user.type(form.getByLabelText('Venue'), 'Arena');
    await user.selectOptions(form.getByLabelText('Category'), 'Concert');
    await user.type(form.getByLabelText('Min price (₹)'), '100');
    await user.type(form.getByLabelText('Max price (₹)'), '2500.50');
    await user.type(form.getByLabelText('From date'), '2027-03-14');
    await user.type(form.getByLabelText('To date'), '2027-03-14');
    await user.click(form.getByRole('button', { name: 'Search' }));

    await screen.findByRole('heading', { name: 'Rock Night' });
    await vi.waitFor(() => expect(searches).toHaveLength(2));
    const params = new URLSearchParams(searches[1]);
    expect(Object.fromEntries(params)).toEqual({
      name: 'rock',
      venue: 'Arena',
      category: 'CONCERT',
      minPrice: '100',
      maxPrice: '2500.50',
      // The local (IST) day 14 March, as exact instants.
      dateFrom: '2027-03-13T18:30:00.000Z',
      dateTo: '2027-03-14T18:29:59.999Z',
    });
  });

  it('searches when Enter is pressed in a field', async () => {
    const searches = mockSearch();
    await renderDashboard();

    await userEvent.type(within(searchForm()).getByLabelText('Name'), 'rock{Enter}');

    await vi.waitFor(() => expect(searches).toEqual(['', '?name=rock']));
  });

  it('starts from the filters in the URL, so a filtered view can be shared', async () => {
    const searches = mockSearch();
    await renderDashboard('/?name=rock&category=SPORTS&maxPrice=500');

    const form = within(searchForm());
    expect(form.getByLabelText('Name')).toHaveValue('rock');
    expect(form.getByLabelText('Category')).toHaveValue('SPORTS');
    expect(form.getByLabelText('Max price (₹)')).toHaveValue('500');
    await vi.waitFor(() => expect(searches).toEqual(['?name=rock&category=SPORTS&maxPrice=500']));
  });

  it('shows inline errors and sends nothing for a price or date range that cannot match', async () => {
    const searches = mockSearch();
    await renderDashboard();
    const user = userEvent.setup();
    const form = within(searchForm());

    await user.type(form.getByLabelText('Min price (₹)'), '500');
    await user.type(form.getByLabelText('Max price (₹)'), '100');
    await user.type(form.getByLabelText('From date'), '2027-03-10');
    await user.type(form.getByLabelText('To date'), '2027-03-09');
    await user.click(form.getByRole('button', { name: 'Search' }));

    expect(form.getByLabelText('Max price (₹)')).toHaveAccessibleDescription(
      'Max price must be at least the min price',
    );
    expect(form.getByLabelText('To date')).toHaveAccessibleDescription(
      'End date must be on or after the start date',
    );
    expect(form.getByLabelText('Max price (₹)')).toHaveFocus();
    expect(searches).toEqual(['']);
  });

  it('clears every filter and goes back to all upcoming events', async () => {
    const searches = mockSearch();
    await renderDashboard('/?name=rock&category=SPORTS');
    const user = userEvent.setup();
    const form = within(searchForm());

    await user.click(form.getByRole('button', { name: 'Clear filters' }));

    expect(form.getByLabelText('Name')).toHaveValue('');
    expect(form.getByLabelText('Category')).toHaveValue('');
    expect(form.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    await vi.waitFor(() => expect(searches.at(-1)).toBe(''));
  });

  it('says when no event matches the filters, rather than claiming there are none', async () => {
    mockSearch([]);
    await renderDashboard('/?name=zzz');
    expect(await screen.findByText('No events match your filters.')).toBeInTheDocument();
    expect(screen.queryByText('No upcoming events yet.')).not.toBeInTheDocument();
  });
});
