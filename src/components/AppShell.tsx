'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { useAuth } from './auth';
import { Spinner } from './ui';

const TABS = [
  { href: '/', label: 'Feed', icon: '🔥' },
  { href: '/new', label: 'New bet', icon: '➕' },
  { href: '/friends', label: 'Friends', icon: '👥' },
  { href: '/me', label: 'Me', icon: '🪙' },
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
  const { ready, userId } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const onLogin = pathname === '/login';

  useEffect(() => {
    if (!ready) return;
    if (!userId && !onLogin) router.replace('/login');
    if (userId && onLogin) router.replace('/');
  }, [ready, userId, onLogin, router]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-bg">
      <main className="flex-1 px-4 pt-6 pb-28">{children}</main>
      {ready && userId && !onLogin && (
        <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-md border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          {TABS.map((t) => {
            const active = t.href === '/' ? pathname === '/' : pathname.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? 'text-accent' : 'text-muted'}`}
              >
                <span className={`text-xl ${active ? '' : 'opacity-50'}`}>{t.icon}</span>
                {t.label}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
