import { NewUser, User } from '../domain/user';

export interface UserRepository {
  create(newUser: NewUser): Promise<User>;
}
