'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { StockProfile, TradeHistory } from '@/components/StockProfile';
import { Button, Empty, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/format';
import type { UserStats } from '@/lib/types';

function UserPage() {
  const { username } = useParams<{ username: string }>();
  const { userId } = useAuth();
  const [stats, setStats] = useState<UserStats | null | undefined>(undefined);
  const [requested, setRequested] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api().userStats(decodeURIComponent(username)).then(setStats);
  }, [username]);

  if (stats === undefined) return <Spinner />;
  if (stats === null) return <Empty>No one goes by @{username}.</Empty>;

  async function addFriend() {
    try {
      await api().sendFriendRequest(stats!.id);
      setRequested(true);
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  const action =
    stats.id === userId ? null : stats.is_friend ? (
      <span className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-muted">✓ Friends</span>
    ) : (
      <Button onClick={addFriend} disabled={requested}>
        {requested ? 'Request sent' : '+ Add friend'}
      </Button>
    );

  return (
    <div className="space-y-10">
      <StockProfile stats={stats} action={action} />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="max-w-2xl">
        <TradeHistory stats={stats} />
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Gate>
      <UserPage />
    </Gate>
  );
}
