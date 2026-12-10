import { ApiError } from '@/api/ApiError';

/** An error whose message is written for the person using the app, so it can be shown as is. */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserFacingError';
  }
}

export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';

/**
 * Only admin requests are ever refused with 403. The role in the token can be out of date (it was
 * changed after sign-in), so the page may offer an action the server then refuses; say why.
 */
export const ADMIN_ONLY_MESSAGE = 'Admins only: this action needs an admin account.';

/** Server messages and our own user-facing ones are shown; anything else stays out of sight. */
export function messageFor(error: unknown): string {
  if (error instanceof ApiError && error.status === 403) return ADMIN_ONLY_MESSAGE;
  if (error instanceof ApiError || error instanceof UserFacingError) return error.message;
  return GENERIC_ERROR_MESSAGE;
}
