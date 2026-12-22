'use client';

import Link from 'next/link';

import { coins, timeLeft } from '@/lib/format';
import type { Bet } from '@/lib/types';

export const STATUS: Record<Bet['status'], { text: string; className: string }> = {
  active: { text: 'IN PROGRESS', className: 'text-warn' },
  voting: { text: 'VOTING', className: 'text-accent' },
  won: { text: 'DONE ✓', className: 'text-success' },
  lost: { text: 'FAILED', className: 'text-danger' },
};

export function BetCard({ bet, mine, now }: { bet: Bet; mine: boolean; now: number }) {
  const status = STATUS[bet.status];
  const sub =
    bet.status === 'active'
      ? timeLeft(bet.deadline, now)
      : bet.status === 'voting' && bet.voting_ends_at
        ? `voting · ${timeLeft(bet.voting_ends_at, now)}`
        : '';

  return (
    <div className="relative rounded-2xl border border-line bg-card p-4 transition hover:border-muted">
      {/* Whole card links to the bet; the username link sits above it. */}
      <Link href={`/bet/${bet.id}`} className="absolute inset-0" aria-label={bet.title} />
      <div className="flex items-center justify-between text-[11px] font-extrabold tracking-wider">
        <span className={status.className}>{status.text}</span>
        <span className="text-sm text-ink">{coins(bet.stake)}</span>
      </div>
      <p className="mt-1 text-lg font-bold">{bet.title}</p>
      <p className="text-sm text-muted">
        {mine ? (
          'You'
        ) : (
          <Link href={`/u/${bet.creator_profile.username}`} className="relative text-accent hover:underline">
            @{bet.creator_profile.username}
          </Link>
        )}
        {sub && ` · ${sub}`}
      </p>
    </div>
  );
}
