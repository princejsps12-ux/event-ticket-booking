import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { EventFilters } from '@/api/eventsApi';
import { filtersFromSearchParams, filtersToSearchParams, hasActiveFilters } from '@/lib/filters';

/**
 * The applied filters live in the URL (?name=rock&category=CONCERT), so a filtered view survives
 * a refresh, works with Back, and can be shared. Applying pushes a history entry.
 */
export function useEventFilters() {
  const [params, setParams] = useSearchParams();
  const query = params.toString();

  const filters = useMemo(() => filtersFromSearchParams(new URLSearchParams(query)), [query]);

  const apply = useCallback(
    (next: EventFilters) => setParams(filtersToSearchParams(next)),
    [setParams],
  );
  const clear = useCallback(() => setParams(new URLSearchParams()), [setParams]);

  return { filters, apply, clear, isFiltered: hasActiveFilters(filters) };
}
