-- ==========================================
-- MIRULIAN DATABASE SCHEMA (MVP + V2 READY)
-- ==========================================

-- 1. PROFILES TABLE
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  bio text,
  avatar_url text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. ANIMES CACHE TABLE (Metadata from Jikan API)
create table public.animes (
  mal_id integer primary key,
  media_type text not null default 'anime',
  title text not null,
  title_english text,
  cover_url text,
  total_episodes integer,
  release_year integer,
  genres text[] not null default '{}',
  synopsis text,
  format text,
  airing_status text,
  season text,
  mal_score numeric(4,2),
  cached_at timestamptz not null default now()
);

-- 3. USER ENTRIES TABLE (Watchlist + Memory Card)
create table public.user_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mal_id integer not null references public.animes(mal_id) on delete cascade,

  -- Tracking
  status text not null default 'plan_to_watch'
    check (status in ('watching', 'completed', 'plan_to_watch', 'on_hold', 'dropped')),
  rewatch_status text not null default 'one_time'
    check (rewatch_status in ('must_rewatch', 'one_time', 'skip')),
  verdict text
    check (verdict in ('masterpiece', 'great', 'good', 'mid', 'bad')),
  score integer
    check (score is null or (score >= 1 and score <= 10)),

  -- Memory Card
  recap_text text,
  opinion_text text,
  favorite_arc text,
  is_spoiler_hidden boolean not null default true,
  is_private boolean not null default false,
  tags text[] not null default '{}',

  -- Rewatch Tracking
  rewatch_count integer not null default 0 check (rewatch_count >= 0),
  last_watched_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (user_id, mal_id)
);

-- 4. REWATCH LOGS TABLE (Detailed history per rewatch)
create table public.rewatch_logs (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.user_entries(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  watched_at timestamptz not null default now(),
  note text
);

-- ==========================================
-- INDEXES
-- ==========================================
create index idx_user_entries_user_id on public.user_entries(user_id);
create index idx_user_entries_mal_id on public.user_entries(mal_id);
create index idx_user_entries_status on public.user_entries(user_id, status);
create index idx_user_entries_tags on public.user_entries using gin(tags);
create index idx_rewatch_logs_entry_id on public.rewatch_logs(entry_id);
create index idx_rewatch_logs_user_id on public.rewatch_logs(user_id);
create index idx_profiles_public_username on public.profiles(username) where is_public = true;
create index idx_user_entries_public_mal_id on public.user_entries(mal_id, updated_at desc) where is_private = false;
create index idx_user_entries_public_user_id on public.user_entries(user_id, updated_at desc) where is_private = false;

-- ==========================================
-- TRIGGERS (Auto updated_at & Auto Profile)
-- ==========================================
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger on_profiles_updated
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

create trigger on_user_entries_updated
  before update on public.user_entries
  for each row execute procedure public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  explicit_username text;
  email_prefix text;
  id_suffix text;
  generated_username text;
  resolved_display_name text;
  raw_avatar text;
  resolved_avatar_url text;
begin
  explicit_username := lower(nullif(trim(new.raw_user_meta_data->>'username'), ''));
  id_suffix := substr(replace(new.id::text, '-', ''), 1, 6);

  if explicit_username is not null then
    generated_username := explicit_username;
  else
    email_prefix := regexp_replace(
      lower(split_part(coalesce(new.email, ''), '@', 1)),
      '[^a-z0-9_]',
      '_',
      'g'
    );
    email_prefix := trim(both '_' from left(email_prefix, 15));
    if length(email_prefix) < 3 then
      email_prefix := 'user';
    end if;
    generated_username := email_prefix || '_' || id_suffix;
  end if;

  resolved_display_name := left(
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      generated_username
    ),
    50
  );

  raw_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data->>'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data->>'picture'), '')
  );
  if raw_avatar is not null and raw_avatar like 'https://%' then
    resolved_avatar_url := raw_avatar;
  end if;

  begin
    insert into public.profiles (id, username, display_name, avatar_url)
    values (new.id, generated_username, resolved_display_name, resolved_avatar_url);
  exception
    when unique_violation then
      if explicit_username is not null then
        raise;
      end if;
      generated_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 12);
      insert into public.profiles (id, username, display_name, avatar_url)
      values (new.id, generated_username, resolved_display_name, resolved_avatar_url);
  end;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
alter table public.profiles enable row level security;
alter table public.animes enable row level security;
alter table public.user_entries enable row level security;
alter table public.rewatch_logs enable row level security;

-- PROFILES POLICIES
create policy "Users can view own profile or public profiles"
  on public.profiles for select
  using ((select auth.uid()) = id or is_public = true);

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ANIMES CACHE POLICIES
create policy "Anyone can view cached animes"
  on public.animes for select
  using (true);

create policy "Authenticated users can insert anime cache"
  on public.animes for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update anime cache"
  on public.animes for update
  to authenticated
  using (true)
  with check (true);

-- USER ENTRIES POLICIES
create policy "Users can view own entries or public non-private entries"
  on public.user_entries for select
  using (
    (select auth.uid()) = user_id
    or (
      is_private = false
      and exists (
        select 1 from public.profiles
        where profiles.id = user_entries.user_id
          and profiles.is_public = true
      )
    )
  );

create policy "Users can insert own entries"
  on public.user_entries for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update own entries"
  on public.user_entries for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own entries"
  on public.user_entries for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- REWATCH LOGS POLICIES
create policy "Users can view own rewatch logs or public non-private entry logs"
  on public.rewatch_logs for select
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1
      from public.user_entries
      join public.profiles on profiles.id = user_entries.user_id
      where user_entries.id = rewatch_logs.entry_id
        and user_entries.is_private = false
        and profiles.is_public = true
    )
  );

create policy "Users can insert own rewatch logs"
  on public.rewatch_logs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own rewatch logs"
  on public.rewatch_logs for delete
  to authenticated
  using ((select auth.uid()) = user_id);
