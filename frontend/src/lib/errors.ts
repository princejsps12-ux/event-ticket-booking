import { ApiError } from '@/api/ApiError';

/** An error whose message is written for the person using the app, so it can be shown as is. */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserFacingError';
  }
}

export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';

/** Server messages and our own user-facing ones are shown; anything else stays out of sight. */
export function messageFor(error: unknown): string {
  if (error instanceof ApiError || error instanceof UserFacingError) return error.message;
  return GENERIC_ERROR_MESSAGE;
}
