import { useId, type InputHTMLAttributes } from 'react';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  error?: string;
}

/** A labelled input whose error is announced as its description and marks it invalid. */
export function TextField({ label, error, className = '', ...props }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-11 rounded-md border-2 bg-card px-3 py-2 text-base text-ink placeholder:text-ink-soft/60 ${error ? 'border-vermilion-ink' : 'border-ink/70'} ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-sm font-medium text-vermilion-ink">
          {error}
        </p>
      )}
    </div>
  );
}
