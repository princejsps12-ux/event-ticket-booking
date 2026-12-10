import { useRef, useState, type FormEvent } from 'react';
import type { EventFilters } from '@/api/eventsApi';
import { EVENT_CATEGORIES, type EventCategory } from '@/api/types';
import { useFocusFirstInvalid } from '@/hooks/useFocusFirstInvalid';
import { CATEGORY_STYLES } from '@/lib/categories';
import { hasActiveFilters, validateFilters, type FilterErrors } from '@/lib/filters';
import { Button } from './ui/Button';
import { SelectField } from './ui/SelectField';
import { TextField } from './ui/TextField';

interface FilterBarProps {
  /** The filters currently applied. When they change, the form fields follow. */
  filters: EventFilters;
  onApply: (filters: EventFilters) => void;
  onClear: () => void;
}

function isCategory(value: string): value is EventCategory {
  return EVENT_CATEGORIES.some((category) => category === value);
}

export function FilterBar({ filters, onApply, onClear }: FilterBarProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<EventFilters>(filters);
  const [errors, setErrors] = useState<FilterErrors>({});

  // The applied filters can change from outside (Clear, the Back button, a pasted link): when they
  // do, the fields start over from them. React's recommended way to reset state on a prop change.
  const [appliedSeen, setAppliedSeen] = useState(filters);
  if (appliedSeen !== filters) {
    setAppliedSeen(filters);
    setDraft(filters);
    setErrors({});
  }

  useFocusFirstInvalid(formRef, errors);

  const set = <K extends keyof EventFilters>(key: K, value: EventFilters[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const found = validateFilters(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) onApply(draft);
  }

  return (
    <form
      ref={formRef}
      role="search"
      aria-label="Search events"
      onSubmit={onSubmit}
      noValidate
      className="rounded-xl border-2 border-ink bg-card p-4 shadow-[4px_4px_0_0_var(--color-ink)] sm:p-5"
    >
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-12 lg:gap-x-4">
        <div className="col-span-2 sm:col-span-1 lg:col-span-4">
          <TextField
            label="Name"
            placeholder="Rock night, summit…"
            value={draft.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </div>
        <div className="col-span-2 sm:col-span-1 lg:col-span-4">
          <TextField
            label="Venue"
            placeholder="City Arena"
            value={draft.venue}
            onChange={(e) => set('venue', e.target.value)}
          />
        </div>
        <div className="col-span-2 lg:col-span-4">
          <SelectField
            label="Category"
            value={draft.category}
            onChange={(e) => set('category', isCategory(e.target.value) ? e.target.value : '')}
          >
            <option value="">All categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_STYLES[category].label}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="lg:col-span-3">
          <TextField
            label="Min price (₹)"
            inputMode="decimal"
            placeholder="0"
            value={draft.minPrice}
            error={errors.minPrice}
            onChange={(e) => set('minPrice', e.target.value)}
          />
        </div>
        <div className="lg:col-span-3">
          <TextField
            label="Max price (₹)"
            inputMode="decimal"
            placeholder="5000"
            value={draft.maxPrice}
            error={errors.maxPrice}
            onChange={(e) => set('maxPrice', e.target.value)}
          />
        </div>
        <div className="lg:col-span-3">
          <TextField
            label="From date"
            type="date"
            className="px-2 text-sm sm:px-3 sm:text-base"
            value={draft.dateFrom}
            error={errors.dateFrom}
            onChange={(e) => set('dateFrom', e.target.value)}
          />
        </div>
        <div className="lg:col-span-3">
          <TextField
            label="To date"
            type="date"
            className="px-2 text-sm sm:px-3 sm:text-base"
            value={draft.dateTo}
            error={errors.dateTo}
            onChange={(e) => set('dateTo', e.target.value)}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button type="submit">Search</Button>
        {hasActiveFilters(filters) && (
          <Button variant="secondary" onClick={onClear}>
            Clear filters
          </Button>
        )}
        <p className="text-sm text-ink-soft">
          Pick a start date to include events that have already started.
        </p>
      </div>
    </form>
  );
}
