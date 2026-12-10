import { createEventSchema, updateEventSchema } from '../../src/schemas/eventSchemas';

const validEvent = {
  code: 'EVT-1',
  name: 'Rock Night',
  venue: 'Main Hall',
  category: 'CONCERT',
  dateTime: '2027-06-01T18:00:00Z',
  ticketPrice: 49.99,
  seatsAvailable: 100,
};

// The domain keeps money as an exact decimal string. The schema is the edge, so it is the one
// place that turns the JSON number into that string; nothing downstream relies on a float.
describe('event schemas turn the ticket price into an exact decimal string', () => {
  it.each([
    [49.99, '49.99'],
    [20, '20.00'],
    [10.5, '10.50'],
    [0.07, '0.07'],
    [99_999_999.99, '99999999.99'],
  ])('create: %p becomes %p', (input, expected) => {
    const parsed = createEventSchema.parse({ ...validEvent, ticketPrice: input });

    expect(parsed.ticketPrice).toBe(expected);
  });

  it('update: a given price becomes a string, an absent one stays absent', () => {
    expect(updateEventSchema.parse({ ticketPrice: 15 }).ticketPrice).toBe('15.00');
    expect(updateEventSchema.parse({ name: 'Renamed' })).not.toHaveProperty('ticketPrice');
  });

  it('still refuses prices the database could not store exactly', () => {
    expect(createEventSchema.safeParse({ ...validEvent, ticketPrice: 1.234 }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...validEvent, ticketPrice: 0 }).success).toBe(false);
  });
});
