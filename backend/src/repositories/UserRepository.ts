import { NewUser, User } from '../domain/user';
import { Outcome } from './Outcome';

export interface UserRepository {
  /** The stored user, or EMAIL_EXISTS when another user already has this email. */
  create(newUser: NewUser): Promise<Outcome<User, 'EMAIL_EXISTS'>>;
  findByEmail(email: string): Promise<User | null>;
}
