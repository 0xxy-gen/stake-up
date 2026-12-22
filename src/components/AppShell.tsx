'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { coins } from '@/lib/format';
import { ticker } from '@/lib/stock';
import { useAuth } from './auth';
import { Spinner } from './ui';

const NAV = [
  { href: '/', label: 'Feed', icon: '🔥' },
  { href: '/new', label: 'New bet', icon: '➕' },
  { href: '/friends', label: 'Friends', icon: '👥' },
  { href: '/me', label: 'My stock', icon: '📈' },
];

/**
 * Renders the page only once auth has loaded and the visitor belongs here
 * (signed in, or signed out for `guest` pages). AppShell does the redirecting.
 */
export function Gate({ guest = false, children }: { guest?: boolean; children: ReactNode }) {
  const { ready, userId } = useAuth();
  return ready && !!userId !== guest ? children : <Spinner />;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { ready, userId, profile } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const onLogin = pathname === '/login';

  useEffect(() => {
    if (!ready) return;
    if (!userId && !onLogin) router.replace('/login');
    if (userId && onLogin) router.replace('/');
  }, [ready, userId, onLogin, router]);

  if (onLogin || !userId) return <main className="min-h-dvh">{children}</main>;

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col border-r border-line px-4 py-6">
        <Link href="/" className="px-3 text-2xl font-black">
          Stake<span className="text-accent">Up</span>
        </Link>
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((n) => {
            const active = n.href === '/' ? pathname === '/' : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 font-semibold transition ${active ? 'bg-card text-accent' : 'text-muted hover:bg-card hover:text-ink'}`}
              >
                <span className="text-lg">{n.icon}</span>
                {n.label}
              </Link>
            );
          })}
        </nav>
        <Link href="/new" className="mt-6 rounded-xl bg-accent py-3 text-center font-bold text-bg transition hover:brightness-110">
          Stake something
        </Link>
        {profile && (
          <Link href="/me" className="mt-auto rounded-xl border border-line p-3 transition hover:border-muted">
            <p className="text-xs font-bold tracking-wider text-muted">{ticker(profile.username)}</p>
            <p className="font-bold">@{profile.username}</p>
            <p className="mt-1 font-extrabold text-accent tabular-nums">{coins(profile.balance)}</p>
          </Link>
        )}
      </aside>
      <main className="min-w-0 flex-1 px-10 py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
