import type { ReactNode } from 'react';

/** Failures interrupt screen readers (alert); confirmations wait politely (status). */
export function Notice({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  const isError = tone === 'error';
  return (
    <p
      role={isError ? 'alert' : 'status'}
      className={`rounded-md border-2 px-3 py-2 text-sm font-medium ${isError ? 'border-vermilion-ink bg-vermilion/10 text-vermilion-ink' : 'border-ink bg-marigold/30 text-ink'}`}
    >
      {children}
    </p>
  );
}
