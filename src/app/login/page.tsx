'use client';

import { useState, type FormEvent } from 'react';

import { Gate } from '@/components/AppShell';
import { Button, inputClass } from '@/components/ui';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/format';

const STEPS = [
  ['🔒', 'Lock coins on a goal', 'Pick a deadline and a stake. The coins leave your balance right away.'],
  ['📸', 'Prove it live', 'Snap proof with your webcam. No uploads, so no old photos.'],
  ['⚖️', 'Friends judge', 'They vote Legit or Cap. Fail, and your stake is split between them.'],
  ['📈', 'Your stock moves', 'Everyone has a share price that tracks their record.'],
];

function LoginPage() {
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const demo = api().demo;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'signIn') {
        await api().signIn(email.trim(), password);
        return;
      }
      const handle = username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(handle)) throw new Error('Username must be 3–20 letters, numbers or underscores.');
      if (await api().usernameTaken(handle)) throw new Error('That username is taken.');
      const signedIn = await api().signUp(email.trim(), password, handle);
      if (!signedIn) {
        setMessage({ text: 'Check your email to confirm your account, then sign in.', error: false });
        setMode('signIn');
      }
    } catch (err) {
      setMessage({ text: errorMessage(err), error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh grid-cols-2">
      <section className="flex flex-col justify-center gap-10 border-r border-line bg-card/40 px-16">
        <div>
          <h1 className="text-7xl font-black">
            Stake<span className="text-accent">Up</span>
          </h1>
          <p className="mt-4 max-w-md text-xl text-muted">Put coins on it. Prove it with a photo. Or pay your friends.</p>
        </div>
        <ol className="grid max-w-xl grid-cols-2 gap-6">
          {STEPS.map(([icon, title, body]) => (
            <li key={title}>
              <p className="text-2xl">{icon}</p>
              <p className="mt-1 font-bold">{title}</p>
              <p className="text-sm text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex items-center justify-center px-16">
        <div className="w-full max-w-sm space-y-4">
          <h2 className="text-3xl font-extrabold">{mode === 'signIn' ? 'Welcome back' : 'Create your account'}</h2>
          {demo && <p className="text-sm text-warn">Demo mode: fake data, any email and password work.</p>}

          <form onSubmit={submit} className="flex flex-col gap-3">
            {mode === 'signUp' && (
              <input className={inputClass} placeholder="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} />
            )}
            <input className={inputClass} type="email" placeholder="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            <input
              className={inputClass}
              type="password"
              placeholder="password (6+ characters)"
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" loading={busy} disabled={!email || password.length < 6}>
              {mode === 'signIn' ? 'Sign in' : 'Create account'}
            </Button>
          </form>
          {message && <p className={`text-sm ${message.error ? 'text-danger' : 'text-success'}`}>{message.text}</p>}
          <button className="text-sm text-muted hover:text-ink" onClick={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')}>
            {mode === 'signIn' ? 'New here? Create an account' : 'Have an account? Sign in'}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <Gate guest>
      <LoginPage />
    </Gate>
  );
}
