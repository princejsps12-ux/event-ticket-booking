import { NewUser, User } from '../domain/user';
import { PrismaClient } from '../generated/prisma/client';
import { isKnownPrismaError, PrismaErrorCode } from '../lib/prismaErrors';
import { Outcome } from './Outcome';
import { UserRepository } from './UserRepository';

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(newUser: NewUser): Promise<Outcome<User, 'EMAIL_EXISTS'>> {
    try {
      return { ok: true, value: await this.prisma.user.create({ data: newUser }) };
    } catch (error) {
      // Relying on the DB unique index (not a read-then-write check) keeps this race-free.
      if (isKnownPrismaError(error, PrismaErrorCode.UNIQUE_CONSTRAINT_VIOLATION)) {
        return { ok: false, reason: 'EMAIL_EXISTS' };
      }
      throw error;
    }
  }

  async updateAdminPasswordHash(
    _email: string,
    _passwordHash: string,
  ): Promise<Outcome<void, 'NOT_FOUND'>> {
    return { ok: false, reason: 'NOT_FOUND' };
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }
}
