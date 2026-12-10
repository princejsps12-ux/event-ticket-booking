import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '@/api/ApiContext';
import { AuthLayout } from '@/components/AuthLayout';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { useAction } from '@/hooks/useAction';
import { useFocusFirstInvalid } from '@/hooks/useFocusFirstInvalid';
import { validateRegister, type RegisterValues } from '@/lib/validation';

export function RegisterPage() {
  const { auth } = useApi();
  const navigate = useNavigate();

  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<RegisterValues>({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof RegisterValues, string>>>({});
  useFocusFirstInvalid(formRef, errors);

  // The backend's register returns the new user, not a token, so the next step is signing in.
  const register = useAction(async (details: RegisterValues) => {
    await auth.register(details);
    navigate('/login', { state: { registered: true } });
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = validateRegister(values);
    if (!result.success) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    void register.run(result.data);
  }

  return (
    <AuthLayout title="Create your account">
      <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {register.error && <Notice tone="error">{register.error}</Notice>}

        <TextField
          label="Name"
          autoComplete="name"
          value={values.name}
          error={errors.name}
          onChange={(e) => setValues({ ...values, name: e.target.value })}
        />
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
          autoComplete="new-password"
          value={values.password}
          error={errors.password}
          onChange={(e) => setValues({ ...values, password: e.target.value })}
        />
        {!errors.password && <p className="-mt-3 text-sm text-ink-soft">At least 8 characters.</p>}
        <Button type="submit" disabled={register.pending}>
          {register.pending ? 'Creating account…' : 'Create account'}
        </Button>
        <p className="text-sm text-ink-soft">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-ink underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
