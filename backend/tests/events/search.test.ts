import request from 'supertest';
import { createApp } from '../../src/app';
import { bearer } from '../helpers/auth';
import { createEvent, daysFromNow, resetDb } from '../helpers/db';

const app = createApp();

const search = (query: Record<string, string> = {}, role: 'USER' | 'ADMIN' = 'USER') =>
  request(app).get('/api/events/search').query(query).set('Authorization', bearer(role));

const codes = (response: request.Response): string[] =>
  response.body.map((event: { code: string }) => event.code);

describe('GET /api/events/search', () => {
  beforeEach(resetDb);

  describe('without filters', () => {
    it('behaves like the list: upcoming events only, soonest first', async () => {
      await createEvent({ code: 'LATER', dateTime: daysFromNow(9) });
      await createEvent({ code: 'PAST', dateTime: daysFromNow(-3) });
      await createEvent({ code: 'SOON', dateTime: daysFromNow(1) });

      const response = await search();

      expect(response.status).toBe(200);
      expect(codes(response)).toEqual(['SOON', 'LATER']);
    });

    it('is open to admins as well as users', async () => {
      expect((await search({}, 'ADMIN')).status).toBe(200);
    });
  });

  describe('name filter', () => {
    beforeEach(async () => {
      await createEvent({ code: 'A', name: 'Summer Rock Night', dateTime: daysFromNow(1) });
      await createEvent({ code: 'B', name: 'Rocky Horror Show', dateTime: daysFromNow(2) });
      await createEvent({ code: 'C', name: 'Jazz Evening', dateTime: daysFromNow(3) });
    });

    it('matches part of the name, ignoring case', async () => {
      expect(codes(await search({ name: 'ROCK' }))).toEqual(['A', 'B']);
      expect(codes(await search({ name: 'night' }))).toEqual(['A']);
    });

    it('returns an empty array when nothing matches', async () => {
      const response = await search({ name: 'opera' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('treats % and _ literally rather than as wildcards', async () => {
      await createEvent({ code: 'D', name: '100% Rock', dateTime: daysFromNow(4) });
      await createEvent({ code: 'E', name: '1000 Rock', dateTime: daysFromNow(5) });

      expect(codes(await search({ name: '100%' }))).toEqual(['D']);
      expect(codes(await search({ name: 'Rock_Night' }))).toEqual([]);
    });

    it('ignores a blank name instead of rejecting it', async () => {
      expect(codes(await search({ name: '  ' }))).toEqual(['A', 'B', 'C']);
    });
  });

  describe('venue filter', () => {
    beforeEach(async () => {
      await createEvent({ code: 'A', venue: 'Madison Square Garden', dateTime: daysFromNow(1) });
      await createEvent({ code: 'B', venue: 'Royal Albert Hall', dateTime: daysFromNow(2) });
      await createEvent({ code: 'C', venue: 'Garden Theatre', dateTime: daysFromNow(3) });
    });

    it('matches part of the venue, ignoring case', async () => {
      expect(codes(await search({ venue: 'GARDEN' }))).toEqual(['A', 'C']);
      expect(codes(await search({ venue: 'albert' }))).toEqual(['B']);
    });

    it('treats % and _ literally', async () => {
      expect(codes(await search({ venue: '%' }))).toEqual([]);
    });
  });

  describe('category filter', () => {
    beforeEach(async () => {
      await createEvent({ code: 'A', category: 'CONCERT', dateTime: daysFromNow(1) });
      await createEvent({ code: 'B', category: 'SPORTS', dateTime: daysFromNow(2) });
      await createEvent({ code: 'C', category: 'CONCERT', dateTime: daysFromNow(3) });
    });

    it('returns only events of that category', async () => {
      expect(codes(await search({ category: 'CONCERT' }))).toEqual(['A', 'C']);
      expect(codes(await search({ category: 'SPORTS' }))).toEqual(['B']);
      expect(codes(await search({ category: 'THEATRE' }))).toEqual([]);
    });

    it.each(['MOVIE', 'concert'])('rejects the unknown category %s with 400', async (category) => {
      const response = await search({ category });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('category');
    });

    it('ignores a blank category', async () => {
      expect(codes(await search({ category: '' }))).toEqual(['A', 'B', 'C']);
    });
  });

  describe('price filters', () => {
    beforeEach(async () => {
      await createEvent({ code: 'CHEAP', ticketPrice: '10.00', dateTime: daysFromNow(1) });
      await createEvent({ code: 'MID', ticketPrice: '49.99', dateTime: daysFromNow(2) });
      await createEvent({ code: 'PRICEY', ticketPrice: '120.50', dateTime: daysFromNow(3) });
    });

    it('minPrice keeps events costing at least that much (inclusive)', async () => {
      expect(codes(await search({ minPrice: '49.99' }))).toEqual(['MID', 'PRICEY']);
    });

    it('maxPrice keeps events costing at most that much (inclusive)', async () => {
      expect(codes(await search({ maxPrice: '49.99' }))).toEqual(['CHEAP', 'MID']);
    });

    it('combines into a range, and a single price works when both are equal', async () => {
      expect(codes(await search({ minPrice: '20', maxPrice: '130' }))).toEqual(['MID', 'PRICEY']);
      expect(codes(await search({ minPrice: '10', maxPrice: '10' }))).toEqual(['CHEAP']);
    });

    it('rejects minPrice greater than maxPrice with 400', async () => {
      const response = await search({ minPrice: '100', maxPrice: '50' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('minPrice');
    });

    it.each([
      ['minPrice', 'abc'],
      ['minPrice', '-5'],
      ['maxPrice', '1e3'],
      ['maxPrice', '10.999'],
    ])('rejects %s=%s with 400', async (field, value) => {
      const response = await search({ [field]: value });

      expect(response.status).toBe(400);
      expect(response.body.error.message).toContain(field);
    });

    it('ignores blank price filters', async () => {
      expect(codes(await search({ minPrice: '', maxPrice: ' ' }))).toEqual([
        'CHEAP',
        'MID',
        'PRICEY',
      ]);
    });
  });
});
