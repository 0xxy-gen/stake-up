import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Api, Bet, Friendship } from './types';

const BET_SELECT =
  '*, creator_profile:profiles!bets_creator_fkey(username, display_name), proofs(photo_path, taken_at), votes(voter, approve)';
const FRIENDSHIP_SELECT =
  'id, status, requester:profiles!friendships_requester_fkey(id, username, display_name), addressee:profiles!friendships_addressee_fkey(id, username, display_name)';

type RawBet = Omit<Bet, 'proof'> & { proofs: Bet['proof'] | NonNullable<Bet['proof']>[] };

// PostgREST returns a one-to-one embed as an object; older versions return an array.
function toBet({ proofs, ...rest }: RawBet): Bet {
  return { ...rest, proof: Array.isArray(proofs) ? (proofs[0] ?? null) : proofs };
}

function check<R extends { data: unknown; error: { message: string } | null }>(res: R): R['data'] {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function supabaseApi(url: string, key: string): Api {
  const sb: SupabaseClient = createClient(url, key);
  const userId = async () => (await sb.auth.getSession()).data.session?.user.id ?? null;

  return {
    demo: false,
    getUserId: userId,
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s?.user.id ?? null));
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, password) {
      check(await sb.auth.signInWithPassword({ email, password }));
    },
    async signUp(email, password, username) {
      const data = check(await sb.auth.signUp({ email, password, options: { data: { username } } }));
      return !!data.session;
    },
    async signOut() {
      await sb.auth.signOut();
    },

    async getProfile(id) {
      return check(await sb.from('profiles').select('*').eq('id', id).maybeSingle());
    },
    async usernameTaken(username) {
      return !!check(await sb.from('profiles').select('id').eq('username', username).maybeSingle());
    },
    async searchUsers(q) {
      const me = await userId();
      return check(
        await sb.from('profiles').select('id, username, display_name').ilike('username', `%${q}%`).neq('id', me).limit(15)
      ) ?? [];
    },
    async getFriendships() {
      return check(await sb.from('friendships').select(FRIENDSHIP_SELECT)) as unknown as Friendship[];
    },
    async sendFriendRequest(addressee) {
      const { error } = await sb.from('friendships').insert({ requester: await userId(), addressee });
      if (error && error.code !== '23505') throw new Error(error.message); // 23505 = already requested
    },
    async acceptFriendRequest(id) {
      check(await sb.from('friendships').update({ status: 'accepted' }).eq('id', id));
    },
    async removeFriendship(id) {
      check(await sb.from('friendships').delete().eq('id', id));
    },

    async getFeed() {
      // Settle anything overdue first (stands in for a cron job).
      await sb.rpc('resolve_due_bets');
      const rows = check(await sb.from('bets').select(BET_SELECT).order('created_at', { ascending: false }).limit(100));
      return (rows as RawBet[]).map(toBet);
    },
    async getBet(id) {
      await sb.rpc('resolve_due_bets');
      const row = check(await sb.from('bets').select(BET_SELECT).eq('id', id).maybeSingle());
      return row ? toBet(row as RawBet) : null;
    },
    async createBet({ title, description, stake, deadline }) {
      return check(
        await sb.rpc('create_bet', {
          p_title: title,
          p_description: description,
          p_stake: stake,
          p_deadline: deadline.toISOString(),
        })
      ) as string;
    },
    async submitProof(betId, photo) {
      const path = `${await userId()}/${betId}-${Date.now()}.jpg`;
      check(await sb.storage.from('proofs').upload(path, photo, { contentType: 'image/jpeg', upsert: false }));
      check(await sb.rpc('submit_proof', { p_bet_id: betId, p_photo_path: path }));
    },
    async vote(betId, approve) {
      check(await sb.rpc('cast_vote', { p_bet_id: betId, p_approve: approve }));
    },
    async photoUrl(path) {
      const { data } = await sb.storage.from('proofs').createSignedUrl(path, 3600);
      return data?.signedUrl ?? null;
    },

    async userStats(username) {
      return check(await sb.rpc('user_stats', { p_username: username }));
    },
    async transactions() {
      return check(
        await sb.from('transactions').select('id, amount, reason, created_at').order('created_at', { ascending: false }).limit(50)
      ) ?? [];
    },
  };
}
