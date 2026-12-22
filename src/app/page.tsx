'use client';

import { useEffect, useState } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { BetCard } from '@/components/BetCard';
import { Empty, Label, Spinner, useNow } from '@/components/ui';
import { api } from '@/lib/api';
import { coins } from '@/lib/format';
import type { Bet } from '@/lib/types';

const WEEK = 7 * 86400000;

function FeedPage() {
  const { userId, profile, refreshProfile } = useAuth();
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

  if (!bets) return <Spinner />;

  const needsVote = bets.filter((b) => b.creator !== userId && b.status === 'voting' && !b.votes.some((v) => v.voter === userId));
  const mine = bets.filter((b) => b.creator === userId && (b.status === 'active' || b.status === 'voting'));
  const friends = bets.filter((b) => b.creator !== userId && !needsVote.includes(b)).slice(0, 30);

  return (
    <div className="space-y-3">
      <header className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Feed</h1>
        {profile && <span className="font-extrabold text-accent">{coins(profile.balance)}</span>}
      </header>

      {needsVote.length > 0 && (
        <>
          <Label>Needs your vote</Label>
          {needsVote.map((b) => (
            <BetCard key={b.id} bet={b} mine={false} now={now} />
          ))}
        </>
      )}

      <Label>Your open bets</Label>
      {mine.length ? mine.map((b) => <BetCard key={b.id} bet={b} mine now={now} />) : <Empty>Nothing on the line. Make a bet from the ➕ tab.</Empty>}

      <Label>Friends</Label>
      {friends.length ? friends.map((b) => <BetCard key={b.id} bet={b} mine={false} now={now} />) : <Empty>No friend activity yet.</Empty>}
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
