/** Stub: behaviour comes in the green commit. */
import type { EventFilters } from '@/api/eventsApi';

export type FilterErrors = Partial<Record<keyof EventFilters, string>>;

export function validateFilters(_filters: EventFilters): FilterErrors {
  return {};
}

export function filtersFromSearchParams(_params: URLSearchParams): EventFilters {
  return {
    name: '',
    venue: '',
    category: '',
    dateFrom: '',
    dateTo: '',
    minPrice: '',
    maxPrice: '',
  };
}

export function filtersToSearchParams(_filters: EventFilters): URLSearchParams {
  return new URLSearchParams();
}

export function hasActiveFilters(_filters: EventFilters): boolean {
  return false;
}
