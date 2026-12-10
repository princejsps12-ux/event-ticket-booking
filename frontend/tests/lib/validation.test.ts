import { validateLogin, validateRegister } from '@/lib/validation';

describe('validateLogin', () => {
  it('accepts a good login and normalises the email like the backend (trim, lowercase)', () => {
    expect(validateLogin({ email: '  Ada@Example.COM ', password: 'secret' })).toEqual({
      success: true,
      data: { email: 'ada@example.com', password: 'secret' },
    });
  });

  it('requires an email and a password', () => {
    expect(validateLogin({ email: '  ', password: '' })).toEqual({
      success: false,
      errors: { email: 'Email is required', password: 'Password is required' },
    });
  });

  it('rejects an email that is not an email', () => {
    expect(validateLogin({ email: 'ada@', password: 'secret' })).toEqual({
      success: false,
      errors: { email: 'Enter a valid email address' },
    });
  });

  it('does not enforce the 8-character minimum on login, as the backend does not', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'short' }).success).toBe(true);
  });

  it('never trims the password', () => {
    expect(validateLogin({ email: 'a@b.co', password: ' pass ' })).toMatchObject({
      data: { password: ' pass ' },
    });
  });
});

describe('validateRegister', () => {
  const valid = { name: ' Ada Lovelace ', email: 'ADA@example.com', password: 'longenough' };

  it('accepts a good registration and trims the name', () => {
    expect(validateRegister(valid)).toEqual({
      success: true,
      data: { name: 'Ada Lovelace', email: 'ada@example.com', password: 'longenough' },
    });
  });

  it('requires a name that is not just spaces', () => {
    expect(validateRegister({ ...valid, name: '   ' })).toEqual({
      success: false,
      errors: { name: 'Name is required' },
    });
  });

  it('rejects a password under 8 characters but accepts exactly 8', () => {
    expect(validateRegister({ ...valid, password: '1234567' })).toEqual({
      success: false,
      errors: { password: 'Password must be at least 8 characters' },
    });
    expect(validateRegister({ ...valid, password: '12345678' }).success).toBe(true);
  });

  it('reports every bad field at once, one message each', () => {
    expect(validateRegister({ name: '', email: 'nope', password: '' })).toEqual({
      success: false,
      errors: {
        name: 'Name is required',
        email: 'Enter a valid email address',
        password: 'Password is required',
      },
    });
  });
});
