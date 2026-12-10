import type { EventCategory } from '@/api/types';

interface CategoryStyle {
  label: string;
  /** Full class names, so Tailwind can see them. */
  stripe: string;
  dot: string;
}

export const CATEGORY_STYLES: Record<EventCategory, CategoryStyle> = {
  CONCERT: { label: 'Concert', stripe: 'bg-concert', dot: 'bg-concert' },
  CONFERENCE: { label: 'Conference', stripe: 'bg-conference', dot: 'bg-conference' },
  SPORTS: { label: 'Sports', stripe: 'bg-sports', dot: 'bg-sports' },
  THEATRE: { label: 'Theatre', stripe: 'bg-theatre', dot: 'bg-theatre' },
};
