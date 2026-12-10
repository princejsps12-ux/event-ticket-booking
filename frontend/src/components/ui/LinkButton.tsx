import { Link, type LinkProps } from 'react-router-dom';

type Variant = 'primary' | 'secondary';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-vermilion text-white shadow-[3px_3px_0_0_var(--color-ink)] hover:bg-vermilion-ink active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_0_var(--color-ink)]',
  secondary: 'border-2 border-ink bg-card text-ink hover:bg-paper-deep',
};

/** A link that looks like a Button: navigation is a link, an action is a button. */
export function LinkButton({
  variant = 'primary',
  className = '',
  ...props
}: LinkProps & { variant?: Variant }) {
  return (
    <Link
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2 font-sans text-base font-bold transition ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}
