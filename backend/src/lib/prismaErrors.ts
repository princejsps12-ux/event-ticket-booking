import { Prisma } from '../generated/prisma/client';

/** The Prisma error codes the repositories translate into domain errors. */
export const PrismaErrorCode = {
  UNIQUE_CONSTRAINT_VIOLATION: 'P2002',
  FOREIGN_KEY_VIOLATION: 'P2003',
  VALUE_OUT_OF_RANGE: 'P2020',
  RECORD_NOT_FOUND: 'P2025',
} as const;

export function isKnownPrismaError(
  error: unknown,
  code: (typeof PrismaErrorCode)[keyof typeof PrismaErrorCode],
): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}
