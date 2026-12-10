import { NewUser, User } from '../domain/user';

export interface UserRepository {
  create(newUser: NewUser): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
}
