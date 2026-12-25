-- © 2026 Angello Leo. All rights reserved. Proprietary software — unauthorized copying, reproduction, or distribution is prohibited.
-- Cross-device sync: one row per transaction, plus one profile row (settings + budgets).
--
-- Devices resolve conflicts with "newest change wins", using `updated_at` (milliseconds,
-- set by the device that made the change). `synced_at` is the server's own write time and
-- is what a device uses to ask "what changed since I last looked?".
-- Rows are never hard-deleted by the app: `deleted` marks them, so deletions reach every
-- device.

create table public.transactions (
  user_id    uuid        not null default auth.uid() references auth.users (id),
  id         text        not null,
  type       text        not null check (type in ('expense', 'income')),
  amount     numeric     not null check (amount >= 0),
  category   text        not null,
  note       text        not null default '',
  date       bigint      not null,
  created_at bigint      not null,
  updated_at bigint      not null,
  deleted    boolean     not null default false,
  synced_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create index transactions_user_synced_idx on public.transactions (user_id, synced_at);

create table public.profiles (
  user_id    uuid        primary key default auth.uid() references auth.users (id),
  settings   jsonb       not null default '{}',
  budgets    jsonb       not null default '{}',
  updated_at bigint      not null,
  synced_at  timestamptz not null default now()
);

-- Stamp the server write time, and skip writes that are older than what is stored: a
-- device that was offline must not overwrite a newer change made somewhere else.
create function public.sync_stamp() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.synced_at := now();
  return new;
end;
$$;

create trigger transactions_sync_stamp
  before insert or update on public.transactions
  for each row execute function public.sync_stamp();

create trigger profiles_sync_stamp
  before insert or update on public.profiles
  for each row execute function public.sync_stamp();

-- Each signed-in user sees and changes only their own rows.
alter table public.transactions enable row level security;
alter table public.profiles enable row level security;

create policy "own transactions" on public.transactions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Signed-out visitors get nothing, and nobody can hard-delete through the API.
revoke all on public.transactions, public.profiles from anon, authenticated;
grant select, insert, update on public.transactions, public.profiles to authenticated;

-- Let open devices hear about changes right away.
alter publication supabase_realtime add table public.transactions, public.profiles;
