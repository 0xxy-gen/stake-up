'use client';

import Link from 'next/link';

import { coins, timeLeft } from '@/lib/format';
import type { Bet } from '@/lib/types';

export const STATUS: Record<Bet['status'], { text: string; className: string }> = {
  active: { text: '⏳ in progress', className: 'bg-sun/30 text-[#8a5a00]' },
  voting: { text: '🗳️ voting', className: 'bg-accent/15 text-accent-deep' },
  won: { text: '💖 done', className: 'bg-success/15 text-[#0b7a5a]' },
  lost: { text: '💔 failed', className: 'bg-danger/15 text-[#c9184a]' },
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
    <div className="relative rounded-3xl border-2 border-line bg-card p-4 shadow-[0_6px_0_var(--color-line)] transition hover:-translate-y-0.5 hover:border-accent">
      {/* Whole card links to the bet; the username link sits above it. */}
      <Link href={`/bet/${bet.id}`} className="absolute inset-0" aria-label={bet.title} />
      <div className="flex items-center justify-between">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${status.className}`}>{status.text}</span>
        <span className="text-sm font-bold">{coins(bet.stake)}</span>
      </div>
      <p className="mt-2 font-display text-lg font-semibold">{bet.title}</p>
      <p className="text-sm text-muted">
        {mine ? (
          'You'
        ) : (
          <Link href={`/u/${bet.creator_profile.username}`} className="relative font-bold text-accent hover:underline">
            @{bet.creator_profile.username}
          </Link>
        )}
        {sub && ` · ${sub}`}
      </p>
    </div>
  );
}
