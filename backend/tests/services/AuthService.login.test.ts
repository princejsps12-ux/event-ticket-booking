import { NewUser, User } from '../../src/domain/user';
import { InvalidCredentialsError } from '../../src/errors/AppError';
import { UserRepository } from '../../src/repositories/UserRepository';
import { PasswordHasher } from '../../src/security/PasswordHasher';
import { TokenService } from '../../src/security/TokenService';
import { AuthService } from '../../src/services/AuthService';

class EmptyUserRepository implements UserRepository {
  create(newUser: NewUser): Promise<User> {
    return Promise.resolve({ ...newUser, id: 'id', createdAt: new Date() });
  }
  findByEmail(): Promise<User | null> {
    return Promise.resolve(null);
  }
}

describe('AuthService.login timing safety', () => {
  it('still runs a password comparison when the email is unknown', async () => {
    const hasher: PasswordHasher = {
      hash: jest.fn().mockResolvedValue('hashed'),
      compare: jest.fn().mockResolvedValue(false),
    };
    const tokens: TokenService = { sign: jest.fn(), verify: jest.fn() };
    const service = new AuthService(new EmptyUserRepository(), hasher, tokens);

    await expect(
      service.login({ email: 'nobody@example.com', password: 'whatever1' }),
    ).rejects.toThrow(InvalidCredentialsError);

    // Skipping the bcrypt work for unknown emails would make them measurably faster to reject.
    expect(hasher.compare).toHaveBeenCalledTimes(1);
    expect(tokens.sign).not.toHaveBeenCalled();
  });
});
