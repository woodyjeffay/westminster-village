-- "Start again" deletes your character, so your old username is free for
-- someone else. Run once in the SQL Editor, after 0001_members.sql.
drop policy if exists "members delete their own profile" on public.profiles;
create policy "members delete their own profile" on public.profiles
  for delete to authenticated using ((select auth.uid()) = id);
