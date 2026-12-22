'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { coins } from '@/lib/format';
import { ticker } from '@/lib/stock';
import { useAuth } from './auth';
import { Spinner } from './ui';

const NAV = [
  { href: '/', label: 'Feed', icon: '💖' },
  { href: '/new', label: 'New bet', icon: '✨' },
  { href: '/friends', label: 'Friends', icon: '👯‍♀️' },
  { href: '/me', label: 'My stock', icon: '📈' },
];

/** Renders the page once the current user has loaded. */
export function Gate({ children }: { children: ReactNode }) {
  const { ready } = useAuth();
  return ready ? children : <Spinner />;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 flex h-dvh w-64 shrink-0 flex-col bg-gradient-to-b from-grape via-[#c03de0] to-accent px-4 py-6 text-on-accent">
        <Link href="/" className="px-3 font-display text-3xl font-bold drop-shadow-[0_2px_0_rgba(59,17,85,0.35)]">
          StakeUp <span className="text-sun">✦</span>
        </Link>
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((n) => {
            const active = n.href === '/' ? pathname === '/' : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-display font-medium transition ${active ? 'bg-card text-grape shadow-[0_4px_0_rgba(59,17,85,0.25)]' : 'text-on-accent/85 hover:bg-white/15'}`}
              >
                <span className="text-lg">{n.icon}</span>
                {n.label}
              </Link>
            );
          })}
        </nav>
        <Link
          href="/new"
          className="mt-6 rounded-full bg-sun py-3 text-center font-display font-semibold text-ink shadow-[0_4px_0_#d9a400] transition hover:brightness-105 active:translate-y-1 active:shadow-none"
        >
          ✨ Stake something
        </Link>
        {profile && (
          <Link href="/me" className="mt-auto rounded-3xl bg-white/15 p-4 backdrop-blur transition hover:bg-white/25">
            <p className="text-xs font-bold tracking-wider text-on-accent/75">{ticker(profile.username)}</p>
            <p className="font-display text-lg font-semibold">@{profile.username}</p>
            <p className="mt-1 font-extrabold tabular-nums">{coins(profile.balance)}</p>
          </Link>
        )}
      </aside>
      <main className="min-w-0 flex-1 px-10 py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
