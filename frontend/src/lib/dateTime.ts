interface FormatOptions {
  /** Defaults to the browser's locale. The zone abbreviation (IST, EST...) depends on it. */
  locale?: string;
  /** Defaults to the browser's timezone. */
  timeZone?: string;
}

/**
 * "Sat, 13 Mar · 7:30 PM IST". Built from Intl parts rather than one format() call so the layout
 * is the same in every locale while the names and the zone abbreviation still come from Intl.
 */
export function formatEventDateTime(iso: string, { locale, timeZone }: FormatOptions = {}): string {
  const parts = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZoneName: 'short',
  }).formatToParts(new Date(iso));

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';

  const date = `${get('weekday')}, ${get('day')} ${get('month')}`;
  const time = `${get('hour')}:${get('minute')} ${get('dayPeriod').toUpperCase()}`;
  return `${date} · ${time} ${get('timeZoneName')}`;
}
