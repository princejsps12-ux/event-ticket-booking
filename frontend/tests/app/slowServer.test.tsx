import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { server } from '../msw/server';
import { makeEvent } from '../helpers/fixtures';
import { API, renderApp } from '../helpers/renderApp';
import { makeSessionToken } from '../helpers/token';

const WAKING = /waking up the server, this can take up to a minute/i;

function holdEvents() {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => (release = resolve));
  server.use(
    http.get(`${API}/api/events/search`, async () => {
      await gate;
      return HttpResponse.json([makeEvent({ name: 'Rock Night' })]);
    }),
  );
  return release;
}

describe('slow server notice', () => {
  it('tells the user the server is waking up when a request is slow, then removes it', async () => {
    const release = holdEvents();

    renderApp({ route: '/', token: makeSessionToken('USER'), slowAfterMs: 50 });

    expect(await screen.findByText(WAKING)).toBeInTheDocument();
    release();
    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
  });

  it('shows nothing when the server answers promptly', async () => {
    server.use(
      http.get(`${API}/api/events/search`, () =>
        HttpResponse.json([makeEvent({ name: 'Rock Night' })]),
      ),
    );

    renderApp({ route: '/', token: makeSessionToken('USER'), slowAfterMs: 50 });

    await screen.findByRole('heading', { name: 'Rock Night' });
    expect(screen.queryByText(WAKING)).not.toBeInTheDocument();
  });
});
