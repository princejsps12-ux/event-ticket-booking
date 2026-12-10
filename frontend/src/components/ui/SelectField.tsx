import { useId, type SelectHTMLAttributes } from 'react';

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string;
}

export function SelectField({ label, children, className = '', ...props }: SelectFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-ink">
        {label}
      </label>
      <select
        id={id}
        className={`min-h-11 rounded-md border-2 border-ink/70 bg-card px-3 py-2 text-base text-ink ${className}`}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
