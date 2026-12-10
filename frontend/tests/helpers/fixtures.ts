import type { EventDto } from '@/api/types';

let counter = 0;

const DAY_MS = 24 * 60 * 60 * 1000;

/** An ISO instant `days` from now (negative: in the past), so tests never age out. */
export function inDays(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

/** An upcoming event. Override only what the test cares about. */
export function makeEvent(overrides: Partial<EventDto> = {}): EventDto {
  counter += 1;
  return {
    id: `event-${counter}`,
    code: `EVT-${counter}`,
    name: `Event ${counter}`,
    venue: 'City Arena',
    category: 'CONCERT',
    dateTime: inDays(30),
    ticketPrice: '49.99',
    seatsAvailable: 12,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}
