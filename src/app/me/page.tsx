'use client';

import { useEffect, useState } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { StockProfile } from '@/components/StockProfile';
import { Button, Label, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { coins, shortDate } from '@/lib/format';
import type { Tx, UserStats } from '@/lib/types';

function MePage() {
  const { profile, refreshProfile } = useAuth();
  const username = profile?.username;
  const [stats, setStats] = useState<UserStats | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);

  useEffect(() => {
    refreshProfile();
    api().transactions().then(setTxs);
  }, [refreshProfile]);

  useEffect(() => {
    if (username) api().userStats(username).then(setStats);
  }, [username]);

  if (!stats) return <Spinner />;

  return (
    <div className="space-y-3">
      <StockProfile stats={stats} />

      <Label>Wallet · {coins(profile?.balance ?? 0)}</Label>
      <ul>
        {txs.map((t) => (
          <li key={t.id} className="flex items-center justify-between py-2">
            <div>
              <p>{t.reason}</p>
              <p className="text-sm text-muted">{shortDate(t.created_at)}</p>
            </div>
            <span className={`font-bold tabular-nums ${t.amount >= 0 ? 'text-success' : 'text-danger'}`}>
              {t.amount >= 0 ? '+' : ''}
              {t.amount}
            </span>
          </li>
        ))}
      </ul>

      <Button variant="secondary" className="mt-6 w-full" onClick={() => api().signOut()}>
        Sign out
      </Button>
      {api().resetDemo && (
        <Button variant="secondary" className="w-full text-warn" onClick={() => api().resetDemo?.()}>
          Reset demo data
        </Button>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Gate>
      <MePage />
    </Gate>
  );
}
