export type Profile = {
  id: string;
  username: string;
  display_name: string;
  balance: number;
  created_at: string;
};

export type Person = Pick<Profile, 'id' | 'username' | 'display_name'>;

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

export type Friendship = {
  id: number;
  status: 'pending' | 'accepted';
  requester: Person;
  addressee: Person;
};

export type Tx = { id: number; amount: number; reason: string; created_at: string };

export type HistoryPoint = { won: boolean; stake: number; at: string };

export type UserStats = Person & {
  balance: number;
  joined: string;
  is_friend: boolean;
  friend_count: number;
  open_bets: number;
  history: HistoryPoint[];
};

/** Everything the UI needs from a backend. Implemented by Supabase and by the in-browser demo. */
export interface Api {
  readonly demo: boolean;
  getUserId(): Promise<string | null>;
  onAuthChange(cb: (userId: string | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  /** Returns false when the account needs email confirmation before signing in. */
  signUp(email: string, password: string, username: string): Promise<boolean>;
  signOut(): Promise<void>;

  getProfile(userId: string): Promise<Profile | null>;
  usernameTaken(username: string): Promise<boolean>;
  searchUsers(query: string): Promise<Person[]>;
  getFriendships(): Promise<Friendship[]>;
  sendFriendRequest(userId: string): Promise<void>;
  acceptFriendRequest(id: number): Promise<void>;
  removeFriendship(id: number): Promise<void>;

  getFeed(): Promise<Bet[]>;
  getBet(id: string): Promise<Bet | null>;
  createBet(input: { title: string; description: string; stake: number; deadline: Date }): Promise<string>;
  submitProof(betId: string, photo: Blob): Promise<void>;
  vote(betId: string, approve: boolean): Promise<void>;
  photoUrl(path: string): Promise<string | null>;

  userStats(username: string): Promise<UserStats | null>;
  transactions(): Promise<Tx[]>;
  resetDemo?(): void;
}
