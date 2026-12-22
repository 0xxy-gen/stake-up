'use client';

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

// Bubbly "press-in" buttons: a solid shadow underneath that disappears when pressed.
const VARIANTS = {
  primary: 'bg-accent text-on-accent shadow-[0_4px_0_var(--color-accent-deep)]',
  secondary: 'bg-card text-ink border-2 border-line shadow-[0_4px_0_var(--color-line)]',
  danger: 'bg-danger text-on-accent shadow-[0_4px_0_#c9184a]',
};

export function Button({
  variant = 'primary',
  loading,
  className = '',
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`h-12 rounded-full px-6 font-display text-[15px] font-semibold tracking-wide transition hover:brightness-105 active:translate-y-1 active:shadow-none disabled:opacity-40 disabled:active:translate-y-0 ${VARIANTS[variant]} ${className}`}
    >
      {loading ? '✨…' : children}
    </button>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-3xl border-2 border-line bg-card p-4 shadow-[0_6px_0_var(--color-line)] ${className}`}>{children}</div>
  );
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border-2 px-4 py-1.5 text-sm font-bold transition ${
        selected
          ? 'border-accent bg-accent text-on-accent shadow-[0_3px_0_var(--color-accent-deep)]'
          : 'border-line bg-card text-ink hover:border-accent'
      }`}
    >
      {children}
    </button>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-5 mb-1 font-display text-sm font-semibold tracking-wider text-grape uppercase">
      <span className="text-accent">✦</span> {children}
    </h2>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted">{children}</p>;
}

export const inputClass =
  'w-full rounded-2xl border-2 border-line bg-card px-4 py-3 text-ink placeholder:text-muted outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15';

export function Spinner() {
  return <div className="mx-auto my-16 h-8 w-8 animate-spin rounded-full border-4 border-line border-t-accent" />;
}

/** Current time, refreshed every 30s, so countdowns stay live without impure renders. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  return now;
}
