interface FormatOptions {
  /** Defaults to the browser's locale. */
  locale?: string;
  /** Defaults to the browser's timezone. */
  timeZone?: string;
}

/** Other English locales that know common abbreviations (IST, CET...) the browser's may not. */
const ABBREVIATION_FALLBACK_LOCALES = ['en-IN', 'en-GB', 'en-US'];

/** "GMT+5:30" or "UTC-3": an offset, not a name people recognise. A bare "GMT" or "UTC" is fine. */
const OFFSET_ONLY = /^(GMT|UTC)[+\-−]/;

function formatParts(date: Date, locale: string | undefined, timeZone: string | undefined) {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZoneName: 'short',
  }).formatToParts(date);
}

function partValue(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes) {
  return parts.find((part) => part.type === type)?.value ?? '';
}

/**
 * The browser's own locale decides the zone name when it has a real one. en-US, for example,
 * knows EST but prints Indian time as "GMT+5:30"; then the first fallback locale with a proper
 * abbreviation wins, and the plain offset is the last resort.
 */
function zoneName(date: Date, locale: string | undefined, timeZone: string | undefined): string {
  const candidates = [locale, ...ABBREVIATION_FALLBACK_LOCALES].map((candidate) =>
    partValue(formatParts(date, candidate, timeZone), 'timeZoneName'),
  );
  return candidates.find((name) => !OFFSET_ONLY.test(name)) ?? candidates[0] ?? '';
}

/**
 * "Sat, 13 Mar · 7:30 PM IST". Built from Intl parts rather than one format() call so the layout
 * is the same in every locale while the names still come from Intl.
 */
export function formatEventDateTime(iso: string, { locale, timeZone }: FormatOptions = {}): string {
  const date = new Date(iso);
  const parts = formatParts(date, locale, timeZone);

  const day = `${partValue(parts, 'weekday')}, ${partValue(parts, 'day')} ${partValue(parts, 'month')}`;
  const time = `${partValue(parts, 'hour')}:${partValue(parts, 'minute')} ${partValue(parts, 'dayPeriod').toUpperCase()}`;
  return `${day} · ${time} ${zoneName(date, locale, timeZone)}`;
}
