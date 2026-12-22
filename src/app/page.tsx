'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { BetCard } from '@/components/BetCard';
import { Empty, Label, Spinner, useNow } from '@/components/ui';
import { Watchlist } from '@/components/Watchlist';
import { api } from '@/lib/api';
import type { Bet } from '@/lib/types';

const WEEK = 7 * 86400000;

function FeedPage() {
  const { userId, refreshProfile } = useAuth();
  const now = useNow();
  const [bets, setBets] = useState<Bet[] | null>(null);

  useEffect(() => {
    api()
      .getFeed()
      .then((all) => {
        // Live bets, plus anything that finished in the last week.
        const cutoff = new Date(Date.now() - WEEK).toISOString();
        setBets(all.filter((b) => b.status === 'active' || b.status === 'voting' || (b.resolved_at ?? '') > cutoff));
        refreshProfile();
      });
  }, [refreshProfile]);

  const needsVote = (bets ?? []).filter((b) => b.creator !== userId && b.status === 'voting' && !b.votes.some((v) => v.voter === userId));
  const mine = (bets ?? []).filter((b) => b.creator === userId && (b.status === 'active' || b.status === 'voting'));
  const friends = (bets ?? []).filter((b) => b.creator !== userId && !needsVote.includes(b)).slice(0, 30);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-8">
      <div className="space-y-2">
        <h1 className="text-4xl font-extrabold">Feed</h1>
        {!bets ? (
          <Spinner />
        ) : (
          <>
            {needsVote.length > 0 && (
              <section className="mt-4 rounded-3xl border-2 border-accent/40 bg-gradient-to-br from-accent/10 via-grape/5 to-sky/10 p-4">
                <h2 className="font-display text-sm font-semibold tracking-wider text-accent-deep uppercase">🗳️ Needs your vote ({needsVote.length})</h2>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {needsVote.map((b) => (
                    <BetCard key={b.id} bet={b} mine={false} now={now} />
                  ))}
                </div>
              </section>
            )}

            <Label>Your open bets</Label>
            {mine.length ? (
              <div className="grid grid-cols-2 gap-3">
                {mine.map((b) => (
                  <BetCard key={b.id} bet={b} mine now={now} />
                ))}
              </div>
            ) : (
              <Empty>
                Nothing on the line.{' '}
                <Link href="/new" className="text-accent hover:underline">
                  Make a bet
                </Link>
              </Empty>
            )}

            <Label>Friends this week</Label>
            {friends.length ? (
              <div className="grid grid-cols-2 gap-3">
                {friends.map((b) => (
                  <BetCard key={b.id} bet={b} mine={false} now={now} />
                ))}
              </div>
            ) : (
              <Empty>No friend activity yet.</Empty>
            )}
          </>
        )}
      </div>

      <aside className="space-y-4 pt-14">{userId && <Watchlist userId={userId} />}</aside>
    </div>
  );
}

export default function Page() {
  return (
    <Gate>
      <FeedPage />
    </Gate>
  );
}
