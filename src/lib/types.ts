export type Profile = {
  id: string;
  username: string;
  display_name: string;
  balance: number;
  created_at: string;
};

export type BetStatus = 'active' | 'voting' | 'won' | 'lost';

export type Bet = {
  id: string;
  creator: string;
  title: string;
  description: string;
  stake: number;
  deadline: string;
  status: BetStatus;
  voting_ends_at: string | null;
  resolved_at: string | null;
  created_at: string;
  creator_profile: Pick<Profile, 'username' | 'display_name'>;
  proof: { photo_path: string; taken_at: string } | null;
  votes: { voter: string; approve: boolean }[];
};

// PostgREST returns a one-to-one embed as an object, but older versions return an array.
type RawBet = Omit<Bet, 'proof'> & { proofs: Bet['proof'] | NonNullable<Bet['proof']>[] };

export const BET_SELECT =
  '*, creator_profile:profiles!bets_creator_fkey(username, display_name), proofs(photo_path, taken_at), votes(voter, approve)';

export function normalizeBet({ proofs, ...rest }: RawBet): Bet {
  return { ...rest, proof: Array.isArray(proofs) ? (proofs[0] ?? null) : proofs };
}
