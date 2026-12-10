import { randomUUID } from 'node:crypto';
import { PublicUser, toPublicUser } from '../domain/user';
import { EmailAlreadyExistsError, InvalidCredentialsError } from '../errors/AppError';
import { UserRepository } from '../repositories/UserRepository';
import { PasswordHasher } from '../security/PasswordHasher';
import { TokenService } from '../security/TokenService';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export class AuthService {
  private dummyHash?: Promise<string>;

  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register({ name, email, password }: RegisterInput): Promise<PublicUser> {
    const passwordHash = await this.passwordHasher.hash(password);
    // Role is fixed here on purpose: registration can never produce an admin.
    const created = await this.users.create({ name, email, passwordHash, role: 'USER' });
    if (!created.ok) throw new EmailAlreadyExistsError();
    return toPublicUser(created.value);
  }

  async login({ email, password }: LoginInput): Promise<{ token: string }> {
    const user = await this.users.findByEmail(email);

    // Compare even when the user does not exist so both failures take the same time.
    const hashToCheck = user?.passwordHash ?? (await this.getDummyHash());
    const passwordMatches = await this.passwordHasher.compare(password, hashToCheck);

    if (!user || !passwordMatches) {
      throw new InvalidCredentialsError();
    }
    return { token: this.tokens.sign({ userId: user.id, role: user.role }) };
  }

  /** Built lazily with the configured cost so it costs the same as a real comparison. */
  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.passwordHasher.hash(randomUUID());
    return this.dummyHash;
  }
}
