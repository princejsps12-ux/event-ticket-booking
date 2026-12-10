/** Stub: behaviour comes in the green commit. */
export interface LoginValues {
  email: string;
  password: string;
}

export interface RegisterValues extends LoginValues {
  name: string;
}

export type ValidationResult<T> =
  { success: true; data: T } | { success: false; errors: Partial<Record<keyof T, string>> };

export function validateLogin(_values: LoginValues): ValidationResult<LoginValues> {
  return { success: true, data: { email: '', password: '' } };
}

export function validateRegister(_values: RegisterValues): ValidationResult<RegisterValues> {
  return { success: true, data: { name: '', email: '', password: '' } };
}
