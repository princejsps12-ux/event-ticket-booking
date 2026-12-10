import { NewUser, User } from '../domain/user';
import { EmailAlreadyExistsError } from '../errors/AppError';
import { Prisma, PrismaClient } from '../generated/prisma/client';
import { UserRepository } from './UserRepository';

const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(newUser: NewUser): Promise<User> {
    try {
      return await this.prisma.user.create({ data: newUser });
    } catch (error) {
      // Relying on the DB unique index (not a read-then-write check) keeps this race-free.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === UNIQUE_CONSTRAINT_VIOLATION
      ) {
        throw new EmailAlreadyExistsError();
      }
      throw error;
    }
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }
}
