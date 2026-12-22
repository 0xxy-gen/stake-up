'use client';

import { useState } from 'react';

import { coins } from '@/lib/format';
import { pct, summarize, ticker, usd, windowed } from '@/lib/stock';
import type { UserStats } from '@/lib/types';
import { PriceChart } from './PriceChart';
import { Chip, useNow } from './ui';

const RANGES: { label: string; days: number | null }[] = [
  { label: '1W', days: 7 },
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: 'ALL', days: null },
];

export function StockProfile({ stats }: { stats: UserStats }) {
  const now = useNow();
  const [range, setRange] = useState<number | null>(null);
  const s = summarize(stats);
  const points = windowed(s.series, range, now);
  const change = s.price / points[0].price - 1;
  const up = change >= 0;

  const cells: { label: string; value: string; className?: string }[] = [
    { label: 'Record', value: `${s.wins}W – ${s.losses}L` },
    { label: 'Win rate', value: s.winRate === null ? '–' : `${Math.round(s.winRate * 100)}%` },
    {
      label: 'Streak',
      value: s.streak ? `${s.streak.won ? 'W' : 'L'}${s.streak.count}` : '–',
      className: s.streak ? (s.streak.won ? 'text-success' : 'text-danger') : undefined,
    },
    { label: 'Best streak', value: `W${s.bestStreak}` },
    { label: 'All-time high', value: usd(s.high) },
    { label: 'All-time low', value: usd(s.low) },
    { label: 'Total staked', value: coins(s.totalStaked) },
    { label: 'Coins lost', value: coins(s.coinsLost) },
    { label: 'Open bets', value: String(stats.open_bets) },
    { label: 'Market cap', value: coins(stats.balance) },
  ];

  return (
    <section className="space-y-4">
      <div>
        <p className="text-sm font-bold tracking-wider text-muted">
          {ticker(stats.username)} · {stats.display_name || stats.username}
        </p>
        <p className="text-5xl font-black tabular-nums">{usd(s.price)}</p>
        <p className={`font-bold tabular-nums ${up ? 'text-success' : 'text-danger'}`}>
          {up ? '▲' : '▼'} {usd(Math.abs(s.price - points[0].price))} ({pct(change)}){' '}
          <span className="text-muted">{RANGES.find((r) => r.days === range)?.label}</span>
        </p>
      </div>

      <PriceChart points={points} up={up} now={now} />

      <div className="flex justify-between">
        {RANGES.map((r) => (
          <Chip key={r.label} selected={range === r.days} onClick={() => setRange(r.days)}>
            {r.label}
          </Chip>
        ))}
      </div>

      <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-card">
        {cells.map((c, i) => (
          <div key={c.label} className={`p-3 ${i >= 2 ? 'border-t border-line' : ''} ${i % 2 ? 'border-l border-line' : ''}`}>
            <dt className="text-xs text-muted">{c.label}</dt>
            <dd className={`font-bold tabular-nums ${c.className ?? ''}`}>{c.value}</dd>
          </div>
        ))}
      </dl>

      <p className="text-xs text-muted">
        IPO’d at $100.00 on {new Date(stats.joined).toLocaleDateString()}. Kept bets push the price up, failed ones knock it
        down harder, and bigger stakes move it more.
      </p>
    </section>
  );
}
