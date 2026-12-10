import { formatEventDateTime } from '@/lib/dateTime';

const ISO = '2027-03-13T14:00:00.000Z';

describe('formatEventDateTime', () => {
  it('shows local date and time with the timezone abbreviation', () => {
    expect(formatEventDateTime(ISO, { locale: 'en-IN', timeZone: 'Asia/Kolkata' })).toBe(
      'Sat, 13 Mar · 7:30 PM IST',
    );
  });

  it('converts to the given timezone, so the same instant reads differently elsewhere', () => {
    expect(formatEventDateTime(ISO, { locale: 'en-US', timeZone: 'America/New_York' })).toBe(
      'Sat, 13 Mar · 9:00 AM EST',
    );
  });

  it('moves the date too when the local day differs from the UTC day', () => {
    expect(
      formatEventDateTime('2027-03-13T22:30:00.000Z', {
        locale: 'en-IN',
        timeZone: 'Asia/Kolkata',
      }),
    ).toBe('Sun, 14 Mar · 4:00 AM IST');
  });

  it('defaults to the browser locale and timezone without throwing', () => {
    expect(formatEventDateTime(ISO)).toMatch(/·.*\d:\d{2} (AM|PM) \S+$/);
  });
});
