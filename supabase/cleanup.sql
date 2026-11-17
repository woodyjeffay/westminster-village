-- Clear out anonymous identities that haven't been back for 90 days, and
-- their characters (profiles go with them: see "on delete cascade").
-- Run now and then in the SQL Editor. Their usernames become free again.
delete from auth.users
where is_anonymous
  and coalesce(last_sign_in_at, created_at) < now() - interval '90 days';
