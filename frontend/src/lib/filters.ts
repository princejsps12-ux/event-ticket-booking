import { EMPTY_FILTERS, type EventFilters } from '@/api/eventsApi';
import { EVENT_CATEGORIES, type EventCategory } from '@/api/types';
import { compareAmounts } from './money';

export type FilterErrors = Partial<Record<keyof EventFilters, string>>;

/** The same shape the backend accepts for a price filter: digits, at most 2 decimals. */
const AMOUNT = /^\d+(\.\d{1,2})?$/;

const FILTER_KEYS = Object.keys(EMPTY_FILTERS) as (keyof EventFilters)[];

function isCategory(value: string): value is EventCategory {
  return EVENT_CATEGORIES.some((category) => category === value);
}

/** Problems the server would reject with a 400, caught before the request is made. */
export function validateFilters(filters: EventFilters): FilterErrors {
  const errors: FilterErrors = {};
  const min = filters.minPrice.trim();
  const max = filters.maxPrice.trim();

  if (min && !AMOUNT.test(min)) errors.minPrice = 'Enter an amount like 10 or 10.50';
  if (max && !AMOUNT.test(max)) errors.maxPrice = 'Enter an amount like 10 or 10.50';

  if (min && max && !errors.minPrice && !errors.maxPrice && compareAmounts(min, max) === 1) {
    errors.maxPrice = 'Max price must be at least the min price';
  }

  // YYYY-MM-DD strings sort the same way the days do.
  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    errors.dateTo = 'End date must be on or after the start date';
  }
  return errors;
}

export function filtersFromSearchParams(params: URLSearchParams): EventFilters {
  const category = params.get('category') ?? '';
  return {
    name: params.get('name') ?? '',
    venue: params.get('venue') ?? '',
    category: isCategory(category) ? category : '',
    dateFrom: params.get('dateFrom') ?? '',
    dateTo: params.get('dateTo') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
  };
}

export function filtersToSearchParams(filters: EventFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = filters[key].trim();
    if (value) params.set(key, value);
  }
  return params;
}

export function hasActiveFilters(filters: EventFilters): boolean {
  return FILTER_KEYS.some((key) => filters[key].trim() !== '');
}
