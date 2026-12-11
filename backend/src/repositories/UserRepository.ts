import { NewUser, User } from '../domain/user';
import { Outcome } from './Outcome';

export interface UserRepository {
  /** The stored user, or EMAIL_EXISTS when another user already has this email. */
  create(newUser: NewUser): Promise<Outcome<User, 'EMAIL_EXISTS'>>;
  findByEmail(email: string): Promise<User | null>;
  /**
   * Replaces the password hash of the ADMIN with this email, in one statement that matches on
   * both the email and the role, so a non-admin can never be touched. NOT_FOUND when no such
   * admin exists.
   */
  updateAdminPasswordHash(email: string, passwordHash: string): Promise<Outcome<void, 'NOT_FOUND'>>;
}
