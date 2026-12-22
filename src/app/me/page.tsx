'use client';

import { useEffect, useState } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { StockProfile, TradeHistory } from '@/components/StockProfile';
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
    <div className="space-y-10">
      <StockProfile
        stats={stats}
        action={
          <div className="flex gap-2">
            {api().resetDemo && (
              <Button variant="secondary" className="text-warn" onClick={() => api().resetDemo?.()}>
                Reset demo
              </Button>
            )}
            <Button variant="secondary" onClick={() => api().signOut()}>
              Sign out
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-10">
        <TradeHistory stats={stats} />
        <div>
          <Label>Wallet · {coins(profile?.balance ?? 0)}</Label>
          <table className="mt-2 w-full text-sm tabular-nums">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-semibold">Date</th>
                <th className="font-semibold">What</th>
                <th className="text-right font-semibold">Coins</th>
              </tr>
            </thead>
            <tbody>
              {txs.map((t) => (
                <tr key={t.id} className="border-b border-line/60">
                  <td className="py-2 text-muted">{shortDate(t.created_at)}</td>
                  <td>{t.reason}</td>
                  <td className={`text-right font-bold ${t.amount >= 0 ? 'text-success' : 'text-danger'}`}>
                    {t.amount >= 0 ? '+' : ''}
                    {t.amount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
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
