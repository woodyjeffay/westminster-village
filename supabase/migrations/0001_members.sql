-- The Westminster Village: characters, and the shared map.
-- Run this once in your Supabase project (SQL Editor → New query → paste → Run).
-- There are no accounts: each browser signs in anonymously (turn on
-- Authentication → Sign In / Providers → Allow anonymous sign-ins), and
-- that identity is what `auth.uid()` means below.

-- ── profiles ─────────────────────────────────────────────────────────────
-- One row per browser that has made a character: the username shown under
-- it, and how it looks. Looks are stored as keys from src/config/avatar.js.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  skin text not null default 'pale',
  hair text not null default 'dark',
  shirt text not null default 'navy',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_shape check (username ~ '^[A-Za-z0-9][A-Za-z0-9-]{1,14}[A-Za-z0-9]$'),
  constraint skin_known check (skin in ('pale', 'fair', 'golden', 'tan', 'brown', 'deep')),
  constraint hair_known check (hair in ('dark', 'brown', 'auburn', 'ginger', 'blond', 'grey', 'pink', 'blue', 'green')),
  constraint shirt_known check (shirt in ('navy', 'red', 'green', 'yellow', 'purple', 'teal', 'pink', 'orange', 'grey', 'white'))
);

-- usernames are unique whatever their case (JO-BLOGGS and jo-bloggs are the same person)
create unique index if not exists profiles_username_unique on public.profiles (lower(username));

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

alter table public.profiles enable row level security;

-- everyone with an identity can see each other's username and look (that's what's on the map)
drop policy if exists "members can read profiles" on public.profiles;
create policy "members can read profiles" on public.profiles
  for select to authenticated using (true);

-- you can only create and change your own
drop policy if exists "members create their own profile" on public.profiles;
create policy "members create their own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
drop policy if exists "members change their own profile" on public.profiles;
create policy "members change their own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- is a username free? (callable before you have a profile; says nothing else about anyone)
create or replace function public.username_available(name text) returns boolean
  language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where lower(username) = lower(name));
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to authenticated;

-- ── the shared map ───────────────────────────────────────────────────────
-- Where members are and what they say travels over Supabase Realtime, on one
-- private channel called "village". Only signed-in members may join it.
-- (In the dashboard, also turn OFF "Allow public access" under Realtime → Settings.)

drop policy if exists "members can listen in the village" on realtime.messages;
create policy "members can listen in the village" on realtime.messages
  for select to authenticated using ((select realtime.topic()) = 'village');
drop policy if exists "members can talk in the village" on realtime.messages;
create policy "members can talk in the village" on realtime.messages
  for insert to authenticated with check ((select realtime.topic()) = 'village');
