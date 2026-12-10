import type { ReactNode } from 'react';
import { Logo } from './Logo';

/** The shared frame of the sign-in and register pages: a dark poster beside the form. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
      <aside
        aria-hidden="true"
        className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-paper md:flex"
      >
        <Logo tone="light" />
        <div>
          <p className="font-mono text-sm tracking-[0.3em] text-marigold uppercase">Admit one</p>
          <p className="mt-4 font-display text-6xl leading-[0.95] font-bold">
            Doors open.
            <br />
            Seats go fast.
          </p>
        </div>
        <p className="font-mono text-xs tracking-widest text-paper/60 uppercase">
          Concerts · Conferences · Sports · Theatre
        </p>
        <span className="absolute -top-16 -right-16 size-56 rounded-full border-[28px] border-vermilion/80" />
      </aside>

      <main className="flex flex-col items-center justify-center gap-8 px-5 py-10">
        <div className="md:hidden">
          <Logo tone="dark" />
        </div>
        <div className="w-full max-w-md rounded-xl border-2 border-ink bg-card p-6 shadow-[6px_6px_0_0_var(--color-ink)] sm:p-8">
          <h1 className="mb-6 font-display text-3xl font-bold">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
