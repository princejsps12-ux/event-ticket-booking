import { EventNotFoundError } from '../../src/errors/AppError';
import { EventService } from '../../src/services/EventService';
import { fakeEventRepository } from '../helpers/fakeEventRepository';

function build() {
  const repository = fakeEventRepository();
  return { repository, service: new EventService(repository) };
}

describe('EventService not-found rules', () => {
  it('update throws EventNotFoundError when the repository finds no event', async () => {
    const { repository, service } = build();
    repository.update.mockResolvedValue(null);

    await expect(service.update('some-id', { name: 'New' })).rejects.toBeInstanceOf(
      EventNotFoundError,
    );
  });

  it('addSeats throws EventNotFoundError when the repository finds no event', async () => {
    const { repository, service } = build();
    repository.addSeats.mockResolvedValue(null);

    await expect(service.addSeats('some-id', 5)).rejects.toBeInstanceOf(EventNotFoundError);
  });

  it('delete throws EventNotFoundError when nothing was deleted', async () => {
    const { repository, service } = build();
    repository.delete.mockResolvedValue(false);

    await expect(service.delete('some-id')).rejects.toBeInstanceOf(EventNotFoundError);
  });

  it('delete resolves quietly when an event was deleted', async () => {
    const { repository, service } = build();
    repository.delete.mockResolvedValue(true);

    await expect(service.delete('some-id')).resolves.toBeUndefined();
  });
});
