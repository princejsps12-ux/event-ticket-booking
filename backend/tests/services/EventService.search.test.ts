import { ValidationError } from '../../src/errors/AppError';
import { EventRepository } from '../../src/repositories/EventRepository';
import { EventService } from '../../src/services/EventService';

// The service's rules are tested against a fake repository, so no database is involved here;
// the HTTP tests cover the real Prisma implementation.
function build(now = new Date('2030-01-01T00:00:00.000Z')) {
  const repository: EventRepository = {
    create: jest.fn(),
    find: jest.fn().mockResolvedValue([]),
  };
  return { repository, service: new EventService(repository, () => now), now };
}

describe('EventService.search', () => {
  it('only looks at upcoming events, measured from the injected clock', async () => {
    const { repository, service, now } = build();

    await service.search({});

    expect(repository.find).toHaveBeenCalledWith(expect.objectContaining({ startsFrom: now }));
  });

  it('passes the price range through unchanged when it is valid', async () => {
    const { repository, service } = build();

    await service.search({ minPrice: '10', maxPrice: '10' });

    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({ minPrice: '10', maxPrice: '10' }),
    );
  });

  it('rejects minPrice greater than maxPrice without querying', async () => {
    const { repository, service } = build();

    await expect(service.search({ minPrice: '100', maxPrice: '99.99' })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(repository.find).not.toHaveBeenCalled();
  });

  it('measures from dateFrom instead of now when it is given, so past events can be found', async () => {
    const { repository, service } = build();
    const dateFrom = new Date('2020-01-01T00:00:00.000Z');
    const dateTo = new Date('2020-12-31T23:59:59.999Z');

    await service.search({ dateFrom, dateTo });

    expect(repository.find).toHaveBeenCalledWith(
      expect.objectContaining({ startsFrom: dateFrom, startsTo: dateTo }),
    );
  });

  it('rejects dateFrom after dateTo without querying', async () => {
    const { repository, service } = build();

    await expect(
      service.search({
        dateFrom: new Date('2030-02-01T00:00:00.000Z'),
        dateTo: new Date('2030-01-01T00:00:00.000Z'),
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(repository.find).not.toHaveBeenCalled();
  });
});
