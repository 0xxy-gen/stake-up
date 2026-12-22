'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { STATUS } from '@/components/BetCard';
import { ProofCamera } from '@/components/ProofCamera';
import { Button, Card, Empty, Spinner, useNow } from '@/components/ui';
import { api } from '@/lib/api';
import { coins, errorMessage, shortDate, timeLeft } from '@/lib/format';
import type { Bet } from '@/lib/types';

function BetPage() {
  const { id } = useParams<{ id: string }>();
  const { userId, refreshProfile } = useAuth();
  const now = useNow();
  const [bet, setBet] = useState<Bet | null | undefined>(undefined);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    () =>
      api()
        .getBet(id)
        .then(async (b) => {
          setBet(b);
          if (b?.proof) setPhotoUrl(await api().photoUrl(b.proof.photo_path));
        }),
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  async function vote(approve: boolean) {
    setVoting(true);
    setError(null);
    try {
      await api().vote(id, approve);
    } catch (e) {
      setError(errorMessage(e));
    }
    await load();
    await refreshProfile();
    setVoting(false);
  }

  async function submitProof(photo: Blob) {
    try {
      await api().submitProof(id, photo);
      setCamera(false);
      await load();
    } catch (e) {
      setCamera(false);
      setError(errorMessage(e));
    }
  }

  if (bet === undefined) return <Spinner />;
  if (bet === null) return <Empty>This bet doesn’t exist, or it belongs to someone you’re not friends with.</Empty>;

  const isMine = bet.creator === userId;
  const status = STATUS[bet.status];
  const yes = bet.votes.filter((v) => v.approve).length;
  const no = bet.votes.length - yes;
  const myVote = bet.votes.find((v) => v.voter === userId);
  const canSubmit = isMine && bet.status === 'active' && new Date(bet.deadline).getTime() > now;
  const whose = isMine ? 'your' : 'their';

  return (
    <div className="grid grid-cols-[minmax(0,440px)_minmax(0,1fr)] items-start gap-10">
      {/* Left: the proof */}
      <div>
        {bet.proof ? (
          photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed storage URL or data URL
            <img src={photoUrl} alt={`Proof for ${bet.title}`} className="aspect-[3/4] w-full rounded-3xl border-4 border-card bg-card object-cover shadow-[0_8px_0_var(--color-line)]" />
          ) : (
            <div className="aspect-[3/4] w-full animate-pulse rounded-3xl bg-card" />
          )
        ) : (
          <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-4 rounded-3xl border-4 border-dashed border-line bg-card/60 px-6 text-center text-muted">
            <span className="text-5xl">📸</span>
            <p>{canSubmit ? 'No proof yet. Take it live with your webcam.' : 'No proof was submitted.'}</p>
            {canSubmit && <Button onClick={() => setCamera(true)}>Take proof photo</Button>}
          </div>
        )}
        {bet.proof && <p className="mt-2 text-sm text-muted">Taken in-app {shortDate(bet.proof.taken_at)}</p>}
      </div>

      {/* Right: details and voting */}
      <div className="space-y-5">
        <div>
          <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${status.className}`}>{status.text}</span>
          <h1 className="mt-1 text-4xl font-extrabold">{bet.title}</h1>
          {bet.description && <p className="mt-2 text-muted">{bet.description}</p>}
        </div>

        <Card className="space-y-3">
          <Row label="Who">
            <Link href={`/u/${bet.creator_profile.username}`} className="text-accent hover:underline">
              {isMine ? 'You' : `@${bet.creator_profile.username}`} ›
            </Link>
          </Row>
          <Row label="Stake">{coins(bet.stake)}</Row>
          <Row label="Deadline">
            {shortDate(bet.deadline)}
            {bet.status === 'active' && ` (${timeLeft(bet.deadline, now)})`}
          </Row>
          {bet.status === 'voting' && bet.voting_ends_at && <Row label="Voting ends">{timeLeft(bet.voting_ends_at, now)}</Row>}
        </Card>

        {bet.proof && (
          <Card>
            <p className="mb-2 text-xs font-bold tracking-widest text-muted uppercase">Votes</p>
            <div className="flex h-3 overflow-hidden rounded-full bg-line">
              {bet.votes.length > 0 && (
                <>
                  <div className="bg-success" style={{ width: `${(yes / bet.votes.length) * 100}%` }} />
                  <div className="bg-danger" style={{ width: `${(no / bet.votes.length) * 100}%` }} />
                </>
              )}
            </div>
            <div className="mt-2 flex justify-between text-sm font-bold tabular-nums">
              <span className="text-success">👍 {yes} Legit</span>
              <span className="text-danger">Cap {no} 👎</span>
            </div>
          </Card>
        )}

        {!isMine && bet.status === 'voting' && (
          <div className="flex gap-3">
            <Button className="flex-1" onClick={() => vote(true)} loading={voting}>
              {myVote?.approve === true ? '✓ Legit' : 'Legit'}
            </Button>
            <Button variant="danger" className="flex-1" onClick={() => vote(false)} loading={voting}>
              {myVote?.approve === false ? '✓ Cap' : 'Cap'}
            </Button>
          </div>
        )}

        {bet.status === 'won' && (
          <p className="text-success">Proof accepted. The stake went back to {isMine ? 'you' : `@${bet.creator_profile.username}`}.</p>
        )}
        {bet.status === 'lost' && (
          <p className="text-danger">
            {bet.proof ? 'Proof rejected by friends.' : 'No proof before the deadline.'} {coins(bet.stake)} was split among{' '}
            {whose} friends.
          </p>
        )}
        {error && <p className="text-sm text-danger">{error}</p>}
      </div>

      {camera && <ProofCamera onSubmit={submitProof} onClose={() => setCamera(false)} />}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}

export default function Page() {
  return (
    <Gate>
      <BetPage />
    </Gate>
  );
}
