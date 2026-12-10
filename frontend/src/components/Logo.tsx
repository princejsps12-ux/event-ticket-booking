export function Logo({ tone }: { tone: 'light' | 'dark' }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-display text-2xl font-bold ${tone === 'light' ? 'text-paper' : 'text-ink'}`}
    >
      <svg viewBox="0 0 32 20" className="h-5 w-8" aria-hidden="true">
        <path
          d="M2 2h28v5a3 3 0 0 0 0 6v5H2v-5a3 3 0 0 0 0-6z"
          fill="var(--color-vermilion)"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path d="M21 3v14" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" />
      </svg>
      Box Office
    </span>
  );
}
