'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { Button, Chip, inputClass, Label, useNow } from '@/components/ui';
import { api } from '@/lib/api';
import { coins, errorMessage } from '@/lib/format';

const DEADLINES = [
  { label: '1 hour', hours: 1 },
  { label: '6 hours', hours: 6 },
  { label: 'Tonight', hours: -1 },
  { label: '1 day', hours: 24 },
  { label: '3 days', hours: 72 },
  { label: '1 week', hours: 168 },
];
const STAKES = [50, 100, 250, 500];

function deadlineFrom(hours: number, now: number): Date {
  if (hours !== -1) return new Date(now + hours * 3600000);
  const d = new Date(now);
  d.setHours(23, 59, 0, 0);
  // If it's already late, "tonight" means tomorrow night.
  if (d.getTime() - now < 30 * 60000) d.setDate(d.getDate() + 1);
  return d;
}

function NewBetPage() {
  const router = useRouter();
  const { profile, refreshProfile } = useAuth();
  const now = useNow();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stake, setStake] = useState(100);
  const [hours, setHours] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const balance = profile?.balance ?? 0;
  const deadline = deadlineFrom(hours, now);
  const valid = title.trim().length >= 3 && stake > 0 && stake <= balance;

  async function create() {
    setBusy(true);
    setError(null);
    try {
      // Recompute from the real clock: the displayed deadline can be up to 30s stale.
      const id = await api().createBet({ title, description, stake, deadline: deadlineFrom(hours, Date.now()) });
      await refreshProfile();
      router.push(`/bet/${id}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <h1 className="text-3xl font-extrabold">New bet</h1>
      <p className="text-sm text-muted">
        Your stake gets locked now. Post photo proof before the deadline and your friends vote. Fail, and it’s split between
        them.
      </p>

      <Label>I will…</Label>
      <input className={inputClass} placeholder="go to the gym" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea
        className={`${inputClass} min-h-20`}
        placeholder="What counts as proof? (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <Label>Deadline</Label>
      <div className="flex flex-wrap gap-2">
        {DEADLINES.map((d) => (
          <Chip key={d.label} selected={hours === d.hours} onClick={() => setHours(d.hours)}>
            {d.label}
          </Chip>
        ))}
      </div>
      <p className="text-sm text-muted">
        Due {deadline.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
      </p>

      <Label>Stake</Label>
      <div className="flex flex-wrap gap-2">
        {STAKES.map((s) => (
          <Chip key={s} selected={stake === s} onClick={() => setStake(s)}>
            {s}
          </Chip>
        ))}
      </div>
      <input
        className={inputClass}
        type="number"
        inputMode="numeric"
        min={1}
        value={stake || ''}
        onChange={(e) => setStake(parseInt(e.target.value, 10) || 0)}
      />
      <p className={`text-sm ${stake > balance ? 'text-danger' : 'text-muted'}`}>Balance: {coins(balance)}</p>

      {error && <p className="text-sm text-danger">{error}</p>}
      <Button className="mt-2 w-full" onClick={create} loading={busy} disabled={!valid}>
        Lock {coins(stake)}
      </Button>
    </div>
  );
}

export default function Page() {
  return (
    <Gate>
      <NewBetPage />
    </Gate>
  );
}
