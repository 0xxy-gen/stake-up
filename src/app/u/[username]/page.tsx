'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { StockProfile } from '@/components/StockProfile';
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

  return (
    <div className="space-y-4">
      <StockProfile stats={stats} />
      {stats.id !== userId &&
        (stats.is_friend ? (
          <p className="text-center text-sm text-muted">✓ Friends</p>
        ) : (
          <Button className="w-full" onClick={addFriend} disabled={requested}>
            {requested ? 'Request sent' : 'Add friend'}
          </Button>
        ))}
      {error && <p className="text-sm text-danger">{error}</p>}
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
