import { useId, type SelectHTMLAttributes } from 'react';

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string;
  error?: string;
}

/** A labelled select whose error, like TextField's, is announced as its description. */
export function SelectField({
  label,
  error,
  children,
  className = '',
  ...props
}: SelectFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-11 rounded-md border-2 bg-card px-3 py-2 text-base text-ink ${error ? 'border-vermilion-ink' : 'border-ink/70'} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-sm font-medium text-vermilion-ink">
          {error}
        </p>
      )}
    </div>
  );
}
