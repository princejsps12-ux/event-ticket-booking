import { clampTickets, getBookingState, MAX_TICKETS_PER_BOOKING } from '@/lib/bookingRules';

const NOW = new Date('2027-03-01T10:00:00Z');
const FUTURE = '2027-03-13T14:00:00.000Z';

describe('getBookingState', () => {
  it('lets you book up to the seats left when that is under the per-booking cap', () => {
    expect(getBookingState({ dateTime: FUTURE, seatsAvailable: 4 }, NOW)).toEqual({
      canBook: true,
      maxTickets: 4,
      cappedByPolicy: false,
    });
  });

  it('allows exactly the cap without flagging it as capped', () => {
    expect(getBookingState({ dateTime: FUTURE, seatsAvailable: 10 }, NOW)).toEqual({
      canBook: true,
      maxTickets: 10,
      cappedByPolicy: false,
    });
  });

  it('caps a booking at 10 tickets when more seats are left, and says so', () => {
    expect(MAX_TICKETS_PER_BOOKING).toBe(10);
    expect(getBookingState({ dateTime: FUTURE, seatsAvailable: 250 }, NOW)).toEqual({
      canBook: true,
      maxTickets: 10,
      cappedByPolicy: true,
    });
  });

  it('is disabled with a reason when the event is sold out', () => {
    expect(getBookingState({ dateTime: FUTURE, seatsAvailable: 0 }, NOW)).toEqual({
      canBook: false,
      reason: 'Sold out',
    });
  });

  it('is disabled with a reason once the event has started', () => {
    expect(getBookingState({ dateTime: '2027-02-28T10:00:00Z', seatsAvailable: 5 }, NOW)).toEqual({
      canBook: false,
      reason: 'Already started',
    });
  });

  it('treats the start instant itself as started, like the backend', () => {
    expect(getBookingState({ dateTime: NOW.toISOString(), seatsAvailable: 5 }, NOW)).toEqual({
      canBook: false,
      reason: 'Already started',
    });
  });

  it('reports started before sold out, because started never goes away', () => {
    expect(getBookingState({ dateTime: '2027-02-28T10:00:00Z', seatsAvailable: 0 }, NOW)).toEqual({
      canBook: false,
      reason: 'Already started',
    });
  });
});

describe('clampTickets', () => {
  it('keeps a count inside 1..max', () => {
    expect(clampTickets(3, 5)).toBe(3);
    expect(clampTickets(0, 5)).toBe(1);
    expect(clampTickets(-4, 5)).toBe(1);
    expect(clampTickets(9, 5)).toBe(5);
  });

  it('rounds fractions down and treats NaN as 1', () => {
    expect(clampTickets(2.9, 5)).toBe(2);
    expect(clampTickets(Number.NaN, 5)).toBe(1);
  });
});
