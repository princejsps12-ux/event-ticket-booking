import { MAX_SEATS } from '../domain/event';

/** An error the API deliberately reports to the client with a stable code. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, 'VALIDATION_ERROR', message);
  }
}

export class EmailAlreadyExistsError extends AppError {
  constructor() {
    super(409, 'EMAIL_ALREADY_EXISTS', 'A user with this email already exists');
  }
}

export class SeatLimitExceededError extends ValidationError {
  constructor() {
    super(`seats: adding this many would exceed the maximum of ${MAX_SEATS} seats per event`);
  }
}

export class EventCodeExistsError extends AppError {
  constructor(code: string) {
    super(409, 'EVENT_CODE_EXISTS', `An event with code "${code}" already exists`);
  }
}

export class EventHasBookingsError extends AppError {
  constructor() {
    super(
      409,
      'EVENT_HAS_BOOKINGS',
      'This event has bookings, cancelled ones included, ' +
        'so it cannot be deleted: booking history is kept',
    );
  }
}

export class RouteNotFoundError extends AppError {
  constructor() {
    super(404, 'ROUTE_NOT_FOUND', 'Route not found');
  }
}

export class EventNotFoundError extends AppError {
  constructor() {
    super(404, 'EVENT_NOT_FOUND', 'Event not found');
  }
}

export class BookingNotFoundError extends AppError {
  constructor() {
    super(404, 'BOOKING_NOT_FOUND', 'Booking not found');
  }
}

export class BookingAlreadyCancelledError extends AppError {
  constructor() {
    super(409, 'BOOKING_ALREADY_CANCELLED', 'This booking has already been cancelled');
  }
}

export class EventAlreadyStartedError extends AppError {
  constructor() {
    super(409, 'EVENT_ALREADY_STARTED', 'This event has already started');
  }
}

export class NotEnoughSeatsError extends AppError {
  constructor(seatsLeft: number) {
    const message =
      seatsLeft === 0
        ? 'This event is sold out'
        : `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left`;
    super(400, 'NOT_ENOUGH_SEATS', message);
  }
}

export class InvalidCredentialsError extends AppError {
  constructor() {
    // One message for "no such email" and "wrong password": never reveal which one it was.
    super(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(401, 'UNAUTHORIZED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Admin access required') {
    super(403, 'FORBIDDEN', message);
  }
}
