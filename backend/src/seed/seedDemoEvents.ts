import { EventRepository } from '../repositories/EventRepository';

export interface SeedDemoEventsResult {
  created: number;
  skipped: number;
}

export async function seedDemoEvents(
  _deps: { events: EventRepository },
  _now: Date = new Date(),
): Promise<SeedDemoEventsResult> {
  return { created: 0, skipped: 0 };
}
