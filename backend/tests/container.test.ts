import { buildContainer } from '../src/container';

describe('buildContainer', () => {
  it('exposes the token service so routers can mount authenticate', () => {
    const { tokenService } = buildContainer();

    const token = tokenService.sign({ userId: 'user-1', role: 'ADMIN' });

    expect(tokenService.verify(token)).toEqual({ userId: 'user-1', role: 'ADMIN' });
  });
});
