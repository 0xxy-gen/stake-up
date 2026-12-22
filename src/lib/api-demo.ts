// In-browser stand-in for Supabase, used when no Supabase keys are configured.
// Same rules as supabase/schema.sql, with data kept in localStorage.

import type { Api, Bet, Friendship, Person, Profile, Tx, UserStats } from './types';

type BetRow = Omit<Bet, 'creator_profile' | 'proof' | 'votes'>;
type DB = {
  profiles: Profile[];
  friendships: { id: number; requester: string; addressee: string; status: 'pending' | 'accepted' }[];
  bets: BetRow[];
  proofs: { bet_id: string; photo_path: string; taken_at: string }[];
  votes: { bet_id: string; voter: string; approve: boolean }[];
  transactions: (Tx & { user_id: string })[];
  photos: Record<string, string>; // path -> data URL
  session: string | null;
  nextId: number;
};

const KEY = 'stakeup-demo-v1';
const ME = 'me';
const HOUR = 3600000;
const DAY = 24 * HOUR;
const iso = (t: number) => new Date(t).toISOString();

function placeholderPhoto(label: string, hue: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,45%)"/><stop offset="1" stop-color="hsl(${hue + 60},70%,22%)"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><text x="300" y="400" font-family="sans-serif" font-size="48" font-weight="700" fill="white" text-anchor="middle">${label}</text><text x="300" y="460" font-family="sans-serif" font-size="24" fill="white" opacity=".7" text-anchor="middle">demo proof photo</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function seed(): DB {
  const now = Date.now();
  let r = 7;
  const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const db: DB = {
    profiles: [
      { id: ME, username: 'you', display_name: 'You', balance: 850, created_at: iso(now - 75 * DAY) },
      { id: 'u1', username: 'maya', display_name: 'Maya', balance: 1340, created_at: iso(now - 80 * DAY) },
      { id: 'u2', username: 'jordan', display_name: 'Jordan', balance: 610, created_at: iso(now - 70 * DAY) },
      { id: 'u3', username: 'sam', display_name: 'Sam', balance: 1020, created_at: iso(now - 40 * DAY) },
      { id: 'u4', username: 'priya', display_name: 'Priya', balance: 1500, created_at: iso(now - 60 * DAY) },
      { id: 'u5', username: 'leo', display_name: 'Leo', balance: 990, created_at: iso(now - 20 * DAY) },
    ],
    friendships: [
      { id: 1, requester: ME, addressee: 'u1', status: 'accepted' },
      { id: 2, requester: 'u2', addressee: ME, status: 'accepted' },
      { id: 3, requester: ME, addressee: 'u3', status: 'accepted' },
      { id: 4, requester: 'u4', addressee: ME, status: 'pending' },
    ],
    bets: [],
    proofs: [],
    votes: [],
    transactions: [],
    photos: {},
    session: null,
    nextId: 100,
  };
  const id = () => `b${db.nextId++}`;
  const add = (b: Omit<BetRow, 'id' | 'voting_ends_at' | 'resolved_at' | 'description'> & Partial<BetRow>, proof?: [string, number, number]) => {
    const bet: BetRow = { id: id(), description: '', voting_ends_at: null, resolved_at: null, ...b };
    db.bets.push(bet);
    if (proof) {
      const path = `${bet.creator}/${bet.id}.jpg`;
      db.photos[path] = placeholderPhoto(proof[0], proof[1]);
      db.proofs.push({ bet_id: bet.id, photo_path: path, taken_at: iso(proof[2]) });
    }
    return bet;
  };

  // Past bets so every profile has a stock chart.
  const titles = ['Gym before work', 'No sugar today', 'Read 20 pages', 'Run 5k', 'Meditate 10 min', 'In bed by 11', 'Cook dinner', 'No phone after 10pm'];
  const winRate: Record<string, number> = { me: 0.7, u1: 0.85, u2: 0.4, u3: 0.6, u4: 0.9, u5: 0.5 };
  for (const p of db.profiles) {
    const start = new Date(p.created_at).getTime() + 2 * DAY;
    const n = 6 + Math.floor(rand() * 10);
    for (let i = 0; i < n; i++) {
      const at = start + ((now - 2 * DAY - start) * (i + rand() * 0.8)) / n;
      add({
        creator: p.id,
        title: titles[Math.floor(rand() * titles.length)],
        stake: [50, 100, 150, 250, 500][Math.floor(rand() * 5)],
        deadline: iso(at - HOUR),
        created_at: iso(at - DAY),
        status: rand() < winRate[p.id] ? 'won' : 'lost',
        resolved_at: iso(at),
      });
    }
  }

  // Live bets for the feed.
  add({ creator: ME, title: 'Go to the gym', description: 'Selfie at the squat rack', stake: 100, deadline: iso(now + 5 * HOUR), created_at: iso(now - 2 * HOUR), status: 'active' });
  add({ creator: ME, title: 'Read 30 pages', stake: 50, deadline: iso(now + 4 * HOUR), created_at: iso(now - 20 * HOUR), status: 'voting', voting_ends_at: iso(now + 22 * HOUR) }, ['📚 page 30!', 210, now - 2 * HOUR]);
  const run = add({ creator: 'u1', title: 'Run 5k before 8am', description: 'Screenshot of the run + selfie', stake: 250, deadline: iso(now + 2 * HOUR), created_at: iso(now - 14 * HOUR), status: 'voting', voting_ends_at: iso(now + 20 * HOUR) }, ['🏃 5.02 km', 140, now - 3 * HOUR]);
  db.votes.push({ bet_id: run.id, voter: 'u3', approve: true });
  add({ creator: 'u2', title: 'Clean my room', stake: 100, deadline: iso(now + 6 * HOUR), created_at: iso(now - 8 * HOUR), status: 'voting', voting_ends_at: iso(now + 23 * HOUR) }, ['🧹 spotless?', 30, now - HOUR]);
  add({ creator: 'u3', title: 'No energy drinks this week', stake: 150, deadline: iso(now + 4 * DAY), created_at: iso(now - DAY), status: 'active' });
  add({ creator: 'u2', title: 'Finish essay draft', stake: 200, deadline: iso(now - DAY), created_at: iso(now - 3 * DAY), status: 'lost', resolved_at: iso(now - DAY) });

  db.transactions = [
    { id: 1, user_id: ME, amount: 1000, reason: 'Welcome bonus', created_at: iso(now - 75 * DAY) },
    { id: 2, user_id: ME, amount: 200, reason: 'Stake returned', created_at: iso(now - 8 * DAY) },
    { id: 3, user_id: ME, amount: 66, reason: 'Friend failed a bet', created_at: iso(now - DAY) },
    { id: 4, user_id: ME, amount: -50, reason: 'Stake locked', created_at: iso(now - 20 * HOUR) },
    { id: 5, user_id: ME, amount: -100, reason: 'Stake locked', created_at: iso(now - 2 * HOUR) },
  ];
  return db;
}

export function demoApi(): Api {
  let db: DB;
  try {
    db = JSON.parse(localStorage.getItem(KEY) ?? '') as DB;
  } catch {
    db = seed();
  }
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      // Storage full or blocked: the demo keeps working in memory.
    }
  };
  save();

  const listeners = new Set<(id: string | null) => void>();
  const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120));
  const nextId = () => db.nextId++;
  const profile = (id: string) => db.profiles.find((p) => p.id === id)!;
  const person = (p: Profile): Person => ({ id: p.id, username: p.username, display_name: p.display_name });
  const friendIds = (u: string) =>
    db.friendships
      .filter((f) => f.status === 'accepted' && (f.requester === u || f.addressee === u))
      .map((f) => (f.requester === u ? f.addressee : f.requester));
  const tx = (user_id: string, amount: number, reason: string) =>
    db.transactions.push({ id: nextId(), user_id, amount, reason, created_at: iso(Date.now()) });
  const me = () => {
    if (!db.session) throw new Error('Not signed in');
    return db.session;
  };

  const view = (b: BetRow): Bet => {
    const p = db.proofs.find((x) => x.bet_id === b.id);
    return {
      ...b,
      creator_profile: { username: profile(b.creator).username, display_name: profile(b.creator).display_name },
      proof: p ? { photo_path: p.photo_path, taken_at: p.taken_at } : null,
      votes: db.votes.filter((v) => v.bet_id === b.id).map(({ voter, approve }) => ({ voter, approve })),
    };
  };

  const settle = (b: BetRow, won: boolean) => {
    if (won) {
      profile(b.creator).balance += b.stake;
      tx(b.creator, b.stake, 'Stake returned');
    } else {
      const friends = friendIds(b.creator);
      const share = friends.length ? Math.floor(b.stake / friends.length) : 0;
      for (const f of friends) {
        profile(f).balance += share;
        tx(f, share, 'Friend failed a bet');
      }
    }
    b.status = won ? 'won' : 'lost';
    b.resolved_at = iso(Date.now());
  };

  const tryClose = (b: BetRow, force: boolean) => {
    const votes = db.votes.filter((v) => v.bet_id === b.id);
    const yes = votes.filter((v) => v.approve).length;
    const enough = votes.length >= Math.min(3, Math.max(friendIds(b.creator).length, 1));
    if (force || enough) settle(b, yes >= votes.length - yes);
  };

  const resolveDue = () => {
    const now = iso(Date.now());
    for (const b of db.bets) {
      if (b.status === 'active' && b.deadline < now) settle(b, false);
      else if (b.status === 'voting' && b.voting_ends_at && b.voting_ends_at < now) tryClose(b, true);
    }
    save();
  };

  const visible = (b: BetRow) => b.creator === db.session || (db.session !== null && friendIds(db.session).includes(b.creator));

  return {
    demo: true,
    getUserId: () => delay(db.session),
    onAuthChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    async signIn() {
      db.session = ME;
      save();
      listeners.forEach((l) => l(ME));
    },
    async signUp(_email, _password, username) {
      profile(ME).username = username;
      profile(ME).display_name = username;
      db.session = ME;
      save();
      listeners.forEach((l) => l(ME));
      return true;
    },
    async signOut() {
      db.session = null;
      save();
      listeners.forEach((l) => l(null));
    },

    getProfile: (id) => delay(db.profiles.find((p) => p.id === id) ?? null),
    usernameTaken: (u) => delay(db.profiles.some((p) => p.username === u && p.id !== ME)),
    searchUsers: (q) =>
      delay(db.profiles.filter((p) => p.id !== db.session && p.username.includes(q.toLowerCase())).map(person)),
    getFriendships: () =>
      delay(
        db.friendships
          .filter((f) => f.requester === db.session || f.addressee === db.session)
          .map((f): Friendship => ({ id: f.id, status: f.status, requester: person(profile(f.requester)), addressee: person(profile(f.addressee)) }))
      ),
    async sendFriendRequest(other) {
      const u = me();
      const exists = db.friendships.some(
        (f) => (f.requester === u && f.addressee === other) || (f.requester === other && f.addressee === u)
      );
      if (!exists) db.friendships.push({ id: nextId(), requester: u, addressee: other, status: 'pending' });
      save();
    },
    async acceptFriendRequest(id) {
      const f = db.friendships.find((x) => x.id === id && x.addressee === me());
      if (f) f.status = 'accepted';
      save();
    },
    async removeFriendship(id) {
      db.friendships = db.friendships.filter((f) => f.id !== id);
      save();
    },

    async getFeed() {
      resolveDue();
      return delay(
        db.bets
          .filter(visible)
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
          .slice(0, 100)
          .map(view)
      );
    },
    async getBet(id) {
      resolveDue();
      const b = db.bets.find((x) => x.id === id);
      return delay(b && visible(b) ? view(b) : null);
    },
    async createBet({ title, description, stake, deadline }) {
      const u = me();
      if (deadline.getTime() < Date.now() + 5 * 60000) throw new Error('Deadline must be at least 5 minutes from now');
      if (!friendIds(u).length) throw new Error('Add at least one friend first, someone has to judge you');
      if (profile(u).balance < stake) throw new Error('Not enough coins for that stake');
      profile(u).balance -= stake;
      const bet: BetRow = {
        id: `b${nextId()}`,
        creator: u,
        title: title.trim(),
        description: description.trim(),
        stake,
        deadline: deadline.toISOString(),
        status: 'active',
        voting_ends_at: null,
        resolved_at: null,
        created_at: iso(Date.now()),
      };
      db.bets.push(bet);
      tx(u, -stake, 'Stake locked');
      save();
      return delay(bet.id);
    },
    async submitProof(betId, photo) {
      const b = db.bets.find((x) => x.id === betId && x.creator === me());
      if (!b || b.status !== 'active') throw new Error('This bet is no longer accepting proof');
      if (new Date(b.deadline).getTime() < Date.now()) throw new Error('Too late, the deadline has passed');
      const path = `${b.creator}/${b.id}-${Date.now()}.jpg`;
      db.photos[path] = await new Promise<string>((res) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result as string);
        reader.readAsDataURL(photo);
      });
      db.proofs.push({ bet_id: b.id, photo_path: path, taken_at: iso(Date.now()) });
      b.status = 'voting';
      b.voting_ends_at = iso(Date.now() + DAY);
      save();
    },
    async vote(betId, approve) {
      const u = me();
      const b = db.bets.find((x) => x.id === betId);
      if (!b || b.status !== 'voting') throw new Error('Voting is closed');
      if (b.creator === u) throw new Error('You cannot vote on your own bet');
      db.votes = db.votes.filter((v) => !(v.bet_id === betId && v.voter === u));
      db.votes.push({ bet_id: betId, voter: u, approve });
      tryClose(b, false);
      save();
    },
    photoUrl: (path) => delay(db.photos[path] ?? null),

    async userStats(username) {
      const p = db.profiles.find((x) => x.username === username.toLowerCase());
      if (!p) return delay(null);
      const bets = db.bets.filter((b) => b.creator === p.id);
      const stats: UserStats = {
        ...person(p),
        balance: p.balance,
        joined: p.created_at,
        is_friend: db.session !== null && friendIds(p.id).includes(db.session),
        friend_count: friendIds(p.id).length,
        open_bets: bets.filter((b) => b.status === 'active' || b.status === 'voting').length,
        history: bets
          .filter((b) => b.status === 'won' || b.status === 'lost')
          .sort((a, b) => ((a.resolved_at ?? '') < (b.resolved_at ?? '') ? -1 : 1))
          .map((b) => ({ won: b.status === 'won', stake: b.stake, at: b.resolved_at! })),
      };
      return delay(stats);
    },
    transactions: () =>
      delay(
        db.transactions
          .filter((t) => t.user_id === db.session)
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
          .map(({ id, amount, reason, created_at }) => ({ id, amount, reason, created_at }))
      ),
    resetDemo() {
      localStorage.removeItem(KEY);
      location.reload();
    },
  };
}
