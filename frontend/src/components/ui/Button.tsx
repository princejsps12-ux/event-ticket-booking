import type { ButtonHTMLAttributes, Ref } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-vermilion text-white shadow-[3px_3px_0_0_var(--color-ink)] hover:bg-vermilion-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_var(--color-ink)]',
  secondary: 'border-2 border-ink bg-card text-ink hover:bg-paper-deep',
  ghost: 'text-ink underline-offset-4 hover:underline',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ref,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; ref?: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2 font-sans text-base font-bold transition disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
