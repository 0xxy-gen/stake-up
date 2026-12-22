'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';

import { Gate } from '@/components/AppShell';
import { useAuth } from '@/components/auth';
import { Button, Card, Empty, inputClass, Label, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/format';
import { ticker } from '@/lib/stock';
import type { Friendship, Person } from '@/lib/types';

function PersonRow({ person, children }: { person: Person; children?: ReactNode }) {
  return (
    <Card className="flex items-center justify-between gap-3 py-3">
      <Link href={`/u/${person.username}`} className="min-w-0 flex-1 hover:underline">
        <p className="truncate font-bold">{person.display_name || person.username}</p>
        <p className="text-sm text-muted">
          @{person.username} · {ticker(person.username)}
        </p>
      </Link>
      <div className="flex items-center gap-2">{children}</div>
    </Card>
  );
}

function FriendsPage() {
  const { userId } = useAuth();
  const [friendships, setFriendships] = useState<Friendship[] | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Person[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => api().getFriendships().then(setFriendships), []);
  useEffect(() => {
    load();
  }, [load]);

  async function search(text: string) {
    setQuery(text);
    const q = text.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    setResults(q.length >= 2 ? await api().searchUsers(q) : []);
  }

  async function run(action: Promise<void>) {
    setError(null);
    try {
      await action;
    } catch (e) {
      setError(errorMessage(e));
    }
    load();
  }

  if (!friendships) return <Spinner />;

  const other = (f: Friendship) => (f.requester.id === userId ? f.addressee : f.requester);
  const accepted = friendships.filter((f) => f.status === 'accepted');
  const incoming = friendships.filter((f) => f.status === 'pending' && f.addressee.id === userId);
  const outgoing = friendships.filter((f) => f.status === 'pending' && f.requester.id === userId);
  const known = new Set(friendships.map((f) => other(f).id));

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-extrabold">Friends</h1>
      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="grid grid-cols-2 items-start gap-10">
        <section className="space-y-3">
          <Label>Find people</Label>
          <input className={inputClass} placeholder="Search by username" autoCapitalize="none" value={query} onChange={(e) => search(e.target.value)} />
          {query.trim().length >= 2 && results.length === 0 && <Empty>No one matches “{query.trim()}”.</Empty>}
          {results.map((p) => (
            <PersonRow key={p.id} person={p}>
              {known.has(p.id) ? (
                <span className="text-sm text-muted">added</span>
              ) : (
                <Button className="h-9 text-sm" onClick={() => run(api().sendFriendRequest(p.id))}>
                  Add
                </Button>
              )}
            </PersonRow>
          ))}

          {incoming.length > 0 && <Label>Requests ({incoming.length})</Label>}
          {incoming.map((f) => (
            <PersonRow key={f.id} person={f.requester}>
              <Button className="h-9 text-sm" onClick={() => run(api().acceptFriendRequest(f.id))}>
                Accept
              </Button>
              <Button variant="secondary" className="h-9 text-sm" onClick={() => run(api().removeFriendship(f.id))} aria-label="Decline">
                ✕
              </Button>
            </PersonRow>
          ))}

          {outgoing.length > 0 && <Label>Sent</Label>}
          {outgoing.map((f) => (
            <PersonRow key={f.id} person={f.addressee}>
              <span className="text-sm text-muted">pending</span>
            </PersonRow>
          ))}
        </section>

        <section className="space-y-3">
          <Label>Your friends ({accepted.length})</Label>
          {accepted.length === 0 && <Empty>Add at least one friend. They’re the ones who judge your proof.</Empty>}
          {accepted.map((f) => (
            <PersonRow key={f.id} person={other(f)} />
          ))}
        </section>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Gate>
      <FriendsPage />
    </Gate>
  );
}
