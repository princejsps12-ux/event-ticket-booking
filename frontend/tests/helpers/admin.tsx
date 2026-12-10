import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { EventDto } from '@/api/types';
import { server } from '../msw/server';
import { API, renderApp } from './renderApp';
import { makeSessionToken } from './token';

/** The nth search answers with the nth list (the last list repeats). */
export function mockSearch(lists: EventDto[][]) {
  const state = { reads: 0 };
  server.use(
    http.get(`${API}/api/events/search`, () =>
      HttpResponse.json(lists[Math.min(state.reads++, lists.length - 1)]),
    ),
  );
  return state;
}

/** Opens the admin events page as an admin and waits until `name` is on screen. */
export async function renderAdmin(name: string) {
  renderApp({ route: '/admin', token: makeSessionToken('ADMIN') });
  await screen.findByRole('heading', { name });
}

export const cardFor = (name: string) =>
  within(screen.getByRole('heading', { name }).closest('article') as HTMLElement);
