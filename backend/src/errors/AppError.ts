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
