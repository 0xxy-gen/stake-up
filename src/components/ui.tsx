'use client';

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';

const VARIANTS = {
  primary: 'bg-accent text-bg',
  secondary: 'bg-card text-ink border border-line',
  danger: 'bg-danger text-ink',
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
      className={`h-12 rounded-2xl px-5 font-bold transition active:scale-[0.98] disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
    >
      {loading ? '…' : children}
    </button>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-card p-4 ${className}`}>{children}</div>;
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-semibold ${selected ? 'border-accent bg-accent text-bg' : 'border-line text-ink'}`}
    >
      {children}
    </button>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <h2 className="mt-4 text-xs font-bold tracking-widest text-muted uppercase">{children}</h2>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted">{children}</p>;
}

export const inputClass =
  'w-full rounded-xl border border-line bg-card px-4 py-3 text-ink placeholder:text-muted outline-none focus:border-accent';

export function Spinner() {
  return <div className="mx-auto my-16 h-6 w-6 animate-spin rounded-full border-2 border-line border-t-accent" />;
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
