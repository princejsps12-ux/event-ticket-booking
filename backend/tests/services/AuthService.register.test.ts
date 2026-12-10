import { User } from '../../src/domain/user';
import { EmailAlreadyExistsError } from '../../src/errors/AppError';
import { PasswordHasher } from '../../src/security/PasswordHasher';
import { TokenService } from '../../src/security/TokenService';
import { AuthService } from '../../src/services/AuthService';
import { fakeUserRepository } from '../helpers/fakeUserRepository';

const stored: User = {
  id: 'user-1',
  name: 'Alice',
  email: 'alice@example.com',
  passwordHash: 'hashed-password',
  role: 'USER',
  createdAt: new Date('2027-01-01T00:00:00Z'),
};

function build() {
  const users = fakeUserRepository();
  const hasher: PasswordHasher = {
    hash: jest.fn().mockResolvedValue('hashed-password'),
    compare: jest.fn(),
  };
  const tokens: TokenService = { sign: jest.fn(), verify: jest.fn() };
  return { users, service: new AuthService(users, hasher, tokens) };
}

describe('AuthService.register', () => {
  const input = { name: 'Alice', email: 'alice@example.com', password: 'password123' };

  it('returns the stored user without its password hash', async () => {
    const { users, service } = build();
    users.create.mockResolvedValue({ ok: true, value: stored });

    const result = await service.register(input);

    expect(result).toEqual({
      id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'USER',
      createdAt: stored.createdAt,
    });
    expect(result).not.toHaveProperty('passwordHash');
  });

  it('maps the EMAIL_EXISTS outcome to EmailAlreadyExistsError', async () => {
    const { users, service } = build();
    users.create.mockResolvedValue({ ok: false, reason: 'EMAIL_EXISTS' });

    await expect(service.register(input)).rejects.toBeInstanceOf(EmailAlreadyExistsError);
  });
});
