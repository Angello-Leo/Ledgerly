-- © 2026 Angello Leo. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
-- The owner adds and removes people in Supabase (Authentication → Users). Removing someone
-- also removes their data; without this, Supabase refuses to delete a user who has any.

alter table public.transactions
  drop constraint transactions_user_id_fkey,
  add constraint transactions_user_id_fkey
    foreign key (user_id) references auth.users (id) on delete cascade;

alter table public.profiles
  drop constraint profiles_user_id_fkey,
  add constraint profiles_user_id_fkey
    foreign key (user_id) references auth.users (id) on delete cascade;
