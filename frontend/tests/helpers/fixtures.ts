import type { EventDto } from '@/api/types';

let counter = 0;

/** An upcoming event. Override only what the test cares about. */
export function makeEvent(overrides: Partial<EventDto> = {}): EventDto {
  counter += 1;
  return {
    id: `event-${counter}`,
    code: `EVT-${counter}`,
    name: `Event ${counter}`,
    venue: 'City Arena',
    category: 'CONCERT',
    dateTime: '2027-03-13T14:00:00.000Z',
    ticketPrice: '49.99',
    seatsAvailable: 12,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}
