'use client';

import { useState, type ReactNode } from 'react';

import { coins, shortDate } from '@/lib/format';
import { pct, priceSeries, summarize, ticker, usd, windowed } from '@/lib/stock';
import type { UserStats } from '@/lib/types';
import { PriceChart } from './PriceChart';
import { Card, Chip, Label, useNow } from './ui';

const RANGES: { label: string; days: number | null }[] = [
  { label: '1W', days: 7 },
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: 'ALL', days: null },
];

/** Investing-style page: price header, big chart, key stats. `action` sits top-right (e.g. Add friend). */
export function StockProfile({ stats, action }: { stats: UserStats; action?: ReactNode }) {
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
      label: 'Current streak',
      value: s.streak ? `${s.streak.won ? 'W' : 'L'}${s.streak.count}` : '–',
      className: s.streak ? (s.streak.won ? 'text-success' : 'text-danger') : undefined,
    },
    { label: 'Best streak', value: `W${s.bestStreak}` },
    { label: 'Open bets', value: String(stats.open_bets) },
    { label: 'All-time high', value: usd(s.high) },
    { label: 'All-time low', value: usd(s.low) },
    { label: 'Total staked', value: coins(s.totalStaked) },
    { label: 'Gems lost', value: coins(s.coinsLost) },
    { label: 'Market cap', value: coins(stats.balance) },
  ];

  return (
    <section className="space-y-6">
      <header className="flex items-end justify-between gap-6">
        <div>
          <p className="text-sm font-bold tracking-wider text-muted">
            {ticker(stats.username)} · {stats.display_name || stats.username} · {stats.friend_count} {stats.friend_count === 1 ? 'friend' : 'friends'}
          </p>
          <div className="flex items-baseline gap-4">
            <p className="text-candy font-display text-6xl font-bold tabular-nums">{usd(s.price)}</p>
            <p className={`text-xl font-bold tabular-nums ${up ? 'text-success' : 'text-danger'}`}>
              {up ? '▲' : '▼'} {usd(Math.abs(s.price - points[0].price))} ({pct(change)})
            </p>
          </div>
        </div>
        {action}
      </header>

      <Card className="p-6">
        <div className="mb-4 flex gap-2">
          {RANGES.map((r) => (
            <Chip key={r.label} selected={range === r.days} onClick={() => setRange(r.days)}>
              {r.label}
            </Chip>
          ))}
        </div>
        <PriceChart points={points} up={up} now={now} />
      </Card>

      <dl className="grid grid-cols-5 overflow-hidden rounded-3xl border-2 border-line bg-card shadow-[0_6px_0_var(--color-line)]">
        {cells.map((c, i) => (
          <div key={c.label} className={`p-4 ${i >= 5 ? 'border-t border-line' : ''} ${i % 5 ? 'border-l border-line' : ''}`}>
            <dt className="text-xs text-muted">{c.label}</dt>
            <dd className={`text-lg font-bold tabular-nums ${c.className ?? ''}`}>{c.value}</dd>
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

/** Every resolved bet as a "trade": result, stake, and the share price after it. Newest first. */
export function TradeHistory({ stats }: { stats: UserStats }) {
  const series = priceSeries(stats);
  const rows = stats.history.map((h, i) => ({ ...h, before: series[i].price, after: series[i + 1].price })).reverse();

  return (
    <div>
      <Label>Trade history</Label>
      {rows.length === 0 ? (
        <p className="py-2 text-sm text-muted">No finished bets yet.</p>
      ) : (
        <table className="mt-2 w-full text-sm tabular-nums">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="py-2 font-semibold">Date</th>
              <th className="font-semibold">Result</th>
              <th className="text-right font-semibold">Stake</th>
              <th className="text-right font-semibold">Price</th>
              <th className="text-right font-semibold">Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-line/60">
                <td className="py-2 text-muted">{shortDate(r.at)}</td>
                <td className={r.won ? 'text-success' : 'text-danger'}>{r.won ? 'Kept' : 'Failed'}</td>
                <td className="text-right">{coins(r.stake)}</td>
                <td className="text-right">{usd(r.after)}</td>
                <td className={`text-right ${r.won ? 'text-success' : 'text-danger'}`}>{pct(r.after / r.before - 1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
