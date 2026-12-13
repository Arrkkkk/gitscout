-- Direct GitHub sign-in: GitHub returns to gitscout.io, not to Supabase Auth, so a new account has no Supabase user
-- and its email no longer lands in auth.users. The email of the person who signed in is kept on the account instead.
-- Additive and reversible: the column is new, auth_user_id only loses its not-null rule, and existing emails are copied once.

alter table gitscout.accounts add column email text
  check (email = lower(email) and length(email) <= 320 and email like '%_@_%');

alter table gitscout.accounts alter column auth_user_id drop not null;

-- Copy the emails Supabase Auth already holds for accounts that signed in through it.
update gitscout.accounts a
set email = lower(u.email)
from auth.users u
where u.id = a.auth_user_id
  and a.email is null
  and u.email is not null
  and length(u.email) <= 320;

grant update (email) on gitscout.accounts to gitscout_app;
