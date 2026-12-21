-- StakeUp database schema.
-- Paste this whole file into the Supabase SQL editor and run it once.
--
-- Money rules (fake coins for v1):
--   * Every new account starts with 1000 coins.
--   * Creating a bet locks the stake immediately (it leaves your balance).
--   * Submit an in-app photo before the deadline -> friends vote for 24h.
--   * Approvals >= rejections (or nobody votes) -> stake comes back to you.
--   * More rejections, or no proof by the deadline -> stake is split among your friends.
-- Balances can only change through the security-definer functions below.

-- ───────────────────────── tables ─────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null default '',
  balance integer not null default 1000 check (balance >= 0),
  created_at timestamptz not null default now()
);

create table public.friendships (
  id bigint generated always as identity primary key,
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
create unique index friendships_pair_idx
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

create table public.bets (
  id uuid primary key default gen_random_uuid(),
  creator uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null default '',
  stake integer not null check (stake > 0),
  deadline timestamptz not null,
  status text not null default 'active' check (status in ('active', 'voting', 'won', 'lost')),
  voting_ends_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index bets_creator_idx on public.bets (creator);

create table public.proofs (
  id bigint generated always as identity primary key,
  bet_id uuid not null unique references public.bets (id) on delete cascade,
  photo_path text not null,
  taken_at timestamptz not null default now()
);

create table public.votes (
  bet_id uuid not null references public.bets (id) on delete cascade,
  voter uuid not null references public.profiles (id) on delete cascade,
  approve boolean not null,
  created_at timestamptz not null default now(),
  primary key (bet_id, voter)
);

create table public.transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  bet_id uuid references public.bets (id) on delete set null,
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);
create index transactions_user_idx on public.transactions (user_id, created_at desc);

-- ───────────────────────── helpers ─────────────────────────

create or replace function public.are_friends(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from friendships
    where status = 'accepted'
      and ((requester = a and addressee = b) or (requester = b and addressee = a))
  );
$$;

create or replace function public.friend_ids(u uuid)
returns setof uuid language sql stable security definer set search_path = public as $$
  select case when requester = u then addressee else requester end
  from friendships
  where status = 'accepted' and (requester = u or addressee = u);
$$;

create or replace function public.can_see_user(target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select target = auth.uid() or are_friends(target, auth.uid());
$$;

-- New auth user -> profile row. Username comes from signUp options.data.username.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username, display_name)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'username')
  );
  insert into transactions (user_id, amount, reason) values (new.id, 1000, 'Welcome bonus');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── game logic ─────────────────────────

create or replace function public.create_bet(
  p_title text, p_description text, p_stake integer, p_deadline timestamptz
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  new_id uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if p_deadline < now() + interval '5 minutes' then
    raise exception 'Deadline must be at least 5 minutes from now';
  end if;
  if p_deadline > now() + interval '90 days' then
    raise exception 'Deadline must be within 90 days';
  end if;
  if not exists (select 1 from friend_ids(me)) then
    raise exception 'Add at least one friend first, someone has to judge you';
  end if;

  update profiles set balance = balance - p_stake
  where id = me and balance >= p_stake;
  if not found then raise exception 'Not enough coins for that stake'; end if;

  insert into bets (creator, title, description, stake, deadline)
  values (me, trim(p_title), coalesce(trim(p_description), ''), p_stake, p_deadline)
  returning id into new_id;

  insert into transactions (user_id, bet_id, amount, reason)
  values (me, new_id, -p_stake, 'Stake locked');
  return new_id;
end;
$$;

-- Settles a bet. Internal only; callers must hold the row lock.
create or replace function public.settle_bet(b bets, p_won boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  friends uuid[];
  share integer;
begin
  if p_won then
    update profiles set balance = balance + b.stake where id = b.creator;
    insert into transactions (user_id, bet_id, amount, reason)
    values (b.creator, b.id, b.stake, 'Stake returned');
  else
    select array_agg(f) into friends from friend_ids(b.creator) f;
    if friends is not null then
      share := b.stake / array_length(friends, 1);
      if share > 0 then
        update profiles set balance = balance + share where id = any (friends);
        insert into transactions (user_id, bet_id, amount, reason)
        select f, b.id, share, 'Friend failed a bet' from unnest(friends) f;
      end if;
    end if;
  end if;
  update bets set status = case when p_won then 'won' else 'lost' end, resolved_at = now()
  where id = b.id;
end;
$$;
revoke execute on function public.settle_bet(bets, boolean) from public, anon, authenticated;

-- Tallies votes and settles if voting is over (or enough votes are in).
create or replace function public.try_close_voting(p_bet_id uuid, p_force boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  b bets;
  yes integer;
  no integer;
  friend_count integer;
begin
  select * into b from bets where id = p_bet_id and status = 'voting' for update;
  if not found then return; end if;

  select count(*) filter (where approve), count(*) filter (where not approve)
  into yes, no from votes where bet_id = p_bet_id;
  select count(*) into friend_count from friend_ids(b.creator);

  if p_force or b.voting_ends_at <= now() or yes + no >= least(3, greatest(friend_count, 1)) then
    perform settle_bet(b, yes >= no);
  end if;
end;
$$;
revoke execute on function public.try_close_voting(uuid, boolean) from public, anon, authenticated;

create or replace function public.submit_proof(p_bet_id uuid, p_photo_path text)
returns void language plpgsql security definer set search_path = public as $$
declare
  b bets;
begin
  select * into b from bets where id = p_bet_id for update;
  if not found or b.creator <> auth.uid() then raise exception 'Bet not found'; end if;
  if b.status <> 'active' then raise exception 'This bet is no longer accepting proof'; end if;
  if now() > b.deadline then raise exception 'Too late, the deadline has passed'; end if;
  if split_part(p_photo_path, '/', 1) <> auth.uid()::text then raise exception 'Bad photo path'; end if;
  if not exists (
    select 1 from storage.objects where bucket_id = 'proofs' and name = p_photo_path
  ) then
    raise exception 'Photo upload not found';
  end if;

  insert into proofs (bet_id, photo_path) values (p_bet_id, p_photo_path);
  update bets set status = 'voting', voting_ends_at = now() + interval '24 hours'
  where id = p_bet_id;
end;
$$;

create or replace function public.cast_vote(p_bet_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  b bets;
begin
  select * into b from bets where id = p_bet_id;
  if not found then raise exception 'Bet not found'; end if;
  if b.creator = auth.uid() then raise exception 'You cannot vote on your own bet'; end if;
  if not are_friends(b.creator, auth.uid()) then raise exception 'Only friends can vote'; end if;
  if b.status <> 'voting' then raise exception 'Voting is closed'; end if;

  insert into votes (bet_id, voter, approve) values (p_bet_id, auth.uid(), p_approve)
  on conflict (bet_id, voter) do update set approve = excluded.approve, created_at = now();

  perform try_close_voting(p_bet_id, false);
end;
$$;

-- Settles everything that's overdue. The app calls this whenever it loads the feed,
-- so no cron job is needed. Safe to call any number of times.
create or replace function public.resolve_due_bets()
returns void language plpgsql security definer set search_path = public as $$
declare
  b bets;
begin
  for b in select * from bets where status = 'active' and deadline < now() for update skip locked loop
    perform settle_bet(b, false);
  end loop;
  for b in select * from bets where status = 'voting' and voting_ends_at < now() loop
    perform try_close_voting(b.id, true);
  end loop;
end;
$$;

-- ───────────────────────── row level security ─────────────────────────

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.bets enable row level security;
alter table public.proofs enable row level security;
alter table public.votes enable row level security;
alter table public.transactions enable row level security;

-- Profiles: anyone signed in can look people up (needed for friend search).
create policy "profiles readable" on public.profiles for select to authenticated using (true);
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- Only display_name is editable from the app. Balance/username are not.
revoke update on public.profiles from anon, authenticated;
grant update (display_name) on public.profiles to authenticated;

-- Friendships
create policy "see own friendships" on public.friendships for select to authenticated
  using (auth.uid() in (requester, addressee));
create policy "send request" on public.friendships for insert to authenticated
  with check (requester = auth.uid() and status = 'pending');
create policy "accept request" on public.friendships for update to authenticated
  using (addressee = auth.uid()) with check (addressee = auth.uid() and status = 'accepted');
create policy "remove friendship" on public.friendships for delete to authenticated
  using (auth.uid() in (requester, addressee));
revoke update on public.friendships from anon, authenticated;
grant update (status) on public.friendships to authenticated;

-- Bets / proofs / votes: visible to the creator and their friends. Writes go through functions.
create policy "see bets" on public.bets for select to authenticated using (can_see_user(creator));
create policy "see proofs" on public.proofs for select to authenticated
  using (exists (select 1 from bets where bets.id = bet_id and can_see_user(bets.creator)));
create policy "see votes" on public.votes for select to authenticated
  using (exists (select 1 from bets where bets.id = bet_id and can_see_user(bets.creator)));
create policy "see own transactions" on public.transactions for select to authenticated
  using (user_id = auth.uid());

-- ───────────────────────── photo storage ─────────────────────────

insert into storage.buckets (id, name, public) values ('proofs', 'proofs', false)
on conflict (id) do nothing;

-- Upload only into your own folder: proofs/<your user id>/...
-- No update/delete policy, so a proof can't be swapped after the fact.
create policy "upload own proofs" on storage.objects for insert to authenticated
  with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "friends see proofs" on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and can_see_user(((storage.foldername(name))[1])::uuid));

-- ───────────────────────── public stock-style stats ─────────────────────────
-- Anyone signed in can see a user's track record (not bet titles/photos, which stay friends-only).

create or replace function public.user_stats(p_username text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'id', p.id,
    'username', p.username,
    'display_name', p.display_name,
    'balance', p.balance,
    'joined', p.created_at,
    'is_friend', are_friends(p.id, auth.uid()),
    'friend_count', (select count(*) from friend_ids(p.id)),
    'open_bets', (select count(*) from bets where creator = p.id and status in ('active', 'voting')),
    'history', coalesce((
      select json_agg(json_build_object('won', status = 'won', 'stake', stake, 'at', resolved_at)
                      order by resolved_at)
      from bets where creator = p.id and status in ('won', 'lost')
    ), '[]'::json)
  )
  from profiles p where p.username = lower(p_username);
$$;
