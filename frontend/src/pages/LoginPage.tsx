import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApi } from '@/api/ApiContext';
import { useAuth } from '@/auth/AuthContext';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { useAction } from '@/hooks/useAction';
import { useFocusFirstInvalid } from '@/hooks/useFocusFirstInvalid';
import { UserFacingError } from '@/lib/errors';
import { validateLogin, type LoginValues } from '@/lib/validation';

export function LoginPage() {
  const { auth } = useApi();
  const { signIn, signOutReason } = useAuth();
  const location = useLocation();
  const justRegistered = (location.state as { registered?: boolean } | null)?.registered === true;

  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<LoginValues>({ email: '', password: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof LoginValues, string>>>({});
  useFocusFirstInvalid(formRef, errors);

  // On success the guard around this page sees the new session and moves on to where the user
  // was headed, so there is nothing to navigate to here.
  const login = useAction(async (credentials: LoginValues) => {
    const { token } = await auth.login(credentials);
    if (!signIn(token)) {
      throw new UserFacingError("We couldn't start your session. Please try again.");
    }
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateLogin(values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    void login.run(result.data);
  }

  return (
    <AuthLayout title="Sign in">
      <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {signOutReason === 'expired' && (
          <Notice tone="info">Your session expired. Please sign in again.</Notice>
        )}
        {justRegistered && !login.error && (
          <Notice tone="info">Account created. Sign in to continue.</Notice>
        )}
        {login.error && <Notice tone="error">{login.error}</Notice>}

        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          error={errors.email}
          onChange={(e) => setValues({ ...values, email: e.target.value })}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={values.password}
          error={errors.password}
          onChange={(e) => setValues({ ...values, password: e.target.value })}
        />
        <Button type="submit" disabled={login.pending}>
          {login.pending ? 'Signing in…' : 'Sign in'}
        </Button>
        <p className="text-sm text-ink-soft">
          New here?{' '}
          <Link to="/register" className="font-bold text-ink underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
