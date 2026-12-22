'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { api } from '@/lib/api';
import { pct, summarize, ticker, usd, windowed } from '@/lib/stock';
import type { UserStats } from '@/lib/types';
import { PriceChart } from './PriceChart';
import { Card, useNow } from './ui';

/** You and your friends as a market watchlist, sorted by 1-week performance. */
export function Watchlist({ userId }: { userId: string }) {
  const now = useNow();
  const [stocks, setStocks] = useState<UserStats[] | null>(null);

  useEffect(() => {
    (async () => {
      const friendships = await api().getFriendships();
      const people = friendships
        .filter((f) => f.status === 'accepted')
        .map((f) => (f.requester.id === userId ? f.addressee : f.requester));
      const me = await api().getProfile(userId);
      const names = [...(me ? [me.username] : []), ...people.map((p) => p.username)];
      const all = await Promise.all(names.map((n) => api().userStats(n)));
      setStocks(all.filter((s): s is UserStats => s !== null));
    })();
  }, [userId]);

  const rows = (stocks ?? [])
    .map((s) => {
      const sum = summarize(s);
      const week = windowed(sum.series, 7, now);
      return { s, price: sum.price, week, change: sum.price / week[0].price - 1 };
    })
    .sort((a, b) => b.change - a.change);

  return (
    <Card className="p-0">
      <div className="flex items-baseline justify-between px-4 pt-4 pb-2">
        <h2 className="text-lg font-semibold">💅 Watchlist</h2>
        <span className="text-xs text-muted">1W</span>
      </div>
      {stocks === null && <p className="px-4 pb-4 text-sm text-muted">Loading…</p>}
      <ul>
        {rows.map(({ s, price, week, change }) => (
          <li key={s.id}>
            <Link
              href={`/u/${s.username}`}
              className="grid grid-cols-[1fr_64px_auto] items-center gap-3 border-t border-line px-4 py-3 transition hover:bg-line/40"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {ticker(s.username)}
                  {s.id === userId && <span className="ml-1 text-xs font-semibold text-muted">you</span>}
                </p>
                <p className="truncate text-xs text-muted">{s.display_name}</p>
              </div>
              <PriceChart points={week} up={change >= 0} now={now} className="h-8" />
              <div className="text-right tabular-nums">
                <p className="text-sm font-bold">{usd(price)}</p>
                <p className={`text-xs font-semibold ${change >= 0 ? 'text-success' : 'text-danger'}`}>{pct(change)}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
