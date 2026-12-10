import { PublicUser, toPublicUser } from '../domain/user';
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
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register({ name, email, password }: RegisterInput): Promise<PublicUser> {
    const passwordHash = await this.passwordHasher.hash(password);
    // Role is fixed here on purpose: registration can never produce an admin.
    const user = await this.users.create({ name, email, passwordHash, role: 'USER' });
    return toPublicUser(user);
  }

  async login({ email, password }: LoginInput): Promise<{ token: string }> {
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new Error('Unknown user');
    }
    if (!(await this.passwordHasher.compare(password, user.passwordHash))) {
      throw new Error('Wrong password');
    }
    return { token: this.tokens.sign({ userId: user.id, role: user.role }) };
  }
}
