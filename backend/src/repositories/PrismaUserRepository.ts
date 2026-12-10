import { PrismaClient } from '../generated/prisma/client';
import { NewUser, User } from '../domain/user';
import { UserRepository } from './UserRepository';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(newUser: NewUser): Promise<User> {
    return this.prisma.user.create({ data: newUser });
  }
}
