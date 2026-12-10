import { ApiError } from '@/api/ApiError';
import { GENERIC_ERROR_MESSAGE, messageFor, UserFacingError } from '@/lib/errors';

describe('messageFor', () => {
  it("shows the server's own message for an API error", () => {
    expect(messageFor(new ApiError(409, 'EVENT_CODE_EXISTS', 'Code taken'))).toBe('Code taken');
  });

  it('shows a user-facing error as is', () => {
    expect(messageFor(new UserFacingError('Pick a seat'))).toBe('Pick a seat');
  });

  it('hides anything unexpected behind a generic message', () => {
    expect(messageFor(new TypeError('x is undefined'))).toBe(GENERIC_ERROR_MESSAGE);
  });

  it('turns any 403 into a clear "admins only" message, whatever the server wrote', () => {
    expect(messageFor(new ApiError(403, 'FORBIDDEN', 'Forbidden'))).toBe(
      'Admins only: this action needs an admin account.',
    );
  });
});
