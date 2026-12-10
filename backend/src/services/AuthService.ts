import { PublicUser, toPublicUser } from '../domain/user';
import { UserRepository } from '../repositories/UserRepository';
import { PasswordHasher } from '../security/PasswordHasher';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register({ name, email, password }: RegisterInput): Promise<PublicUser> {
    const passwordHash = await this.passwordHasher.hash(password);
    // Role is fixed here on purpose: registration can never produce an admin.
    const user = await this.users.create({ name, email, passwordHash, role: 'USER' });
    return toPublicUser(user);
  }
}
