import { EMPTY_FILTERS } from '@/api/eventsApi';
import {
  filtersFromSearchParams,
  filtersToSearchParams,
  hasActiveFilters,
  validateFilters,
} from '@/lib/filters';

const withFilters = (overrides: Partial<typeof EMPTY_FILTERS>) => ({
  ...EMPTY_FILTERS,
  ...overrides,
});

describe('validateFilters', () => {
  it('accepts no filters and sensible ones', () => {
    expect(validateFilters(EMPTY_FILTERS)).toEqual({});
    expect(
      validateFilters(
        withFilters({
          minPrice: '10',
          maxPrice: '10.50',
          dateFrom: '2027-03-01',
          dateTo: '2027-03-31',
        }),
      ),
    ).toEqual({});
  });

  it('wants prices written like the backend does: digits with at most 2 decimals', () => {
    const message = 'Enter an amount like 10 or 10.50';
    expect(validateFilters(withFilters({ minPrice: 'abc' }))).toEqual({ minPrice: message });
    expect(validateFilters(withFilters({ maxPrice: '10.505' }))).toEqual({ maxPrice: message });
    expect(validateFilters(withFilters({ minPrice: '-5' }))).toEqual({ minPrice: message });
    expect(validateFilters(withFilters({ minPrice: '1e3' }))).toEqual({ minPrice: message });
    expect(validateFilters(withFilters({ minPrice: ' 10.5 ' }))).toEqual({});
  });

  it('rejects a min price above the max price, compared exactly', () => {
    const message = 'Max price must be at least the min price';
    expect(validateFilters(withFilters({ minPrice: '500', maxPrice: '100' }))).toEqual({
      maxPrice: message,
    });
    expect(validateFilters(withFilters({ minPrice: '10', maxPrice: '9.99' }))).toEqual({
      maxPrice: message,
    });
    expect(validateFilters(withFilters({ minPrice: '0.10', maxPrice: '0.1' }))).toEqual({});
  });

  it('rejects an end date before the start date, but allows the same day', () => {
    expect(validateFilters(withFilters({ dateFrom: '2027-03-10', dateTo: '2027-03-09' }))).toEqual({
      dateTo: 'End date must be on or after the start date',
    });
    expect(validateFilters(withFilters({ dateFrom: '2027-03-10', dateTo: '2027-03-10' }))).toEqual(
      {},
    );
  });

  it('reports a bad price instead of the range when one side is unusable', () => {
    expect(validateFilters(withFilters({ minPrice: 'abc', maxPrice: '5' }))).toEqual({
      minPrice: 'Enter an amount like 10 or 10.50',
    });
  });
});

describe('filters in the URL', () => {
  it('reads every filter from the query string', () => {
    const params = new URLSearchParams(
      'name=rock&venue=Arena&category=CONCERT&dateFrom=2027-03-01&dateTo=2027-03-31&minPrice=10&maxPrice=99.50',
    );
    expect(filtersFromSearchParams(params)).toEqual({
      name: 'rock',
      venue: 'Arena',
      category: 'CONCERT',
      dateFrom: '2027-03-01',
      dateTo: '2027-03-31',
      minPrice: '10',
      maxPrice: '99.50',
    });
  });

  it('ignores unknown categories and unrelated parameters', () => {
    expect(filtersFromSearchParams(new URLSearchParams('category=BALLET&utm=x'))).toEqual(
      EMPTY_FILTERS,
    );
  });

  it('writes only the filters that are set, trimmed, in a fixed order', () => {
    const params = filtersToSearchParams(
      withFilters({ maxPrice: '500', name: '  rock ', category: 'SPORTS', venue: '   ' }),
    );
    expect(params.toString()).toBe('name=rock&category=SPORTS&maxPrice=500');
  });

  it('round-trips', () => {
    const filters = withFilters({ name: 'rock fest', dateFrom: '2027-03-01', minPrice: '1.5' });
    expect(filtersFromSearchParams(filtersToSearchParams(filters))).toEqual(filters);
  });
});

describe('hasActiveFilters', () => {
  it('is true only when something is set', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters(withFilters({ name: '   ' }))).toBe(false);
    expect(hasActiveFilters(withFilters({ category: 'THEATRE' }))).toBe(true);
  });
});
