-- Faza 3 — profiles + role për restaurant_admin
-- Ekzekuto në Supabase SQL Editor pas supabase/queries/kontrolli_databazes.sql.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer'
    check (role in ('customer', 'restaurant_admin', 'driver')),
  full_name text,
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'Profili i përdoruesit; role restaurant_admin për menaxhim produktesh.';

alter table public.profiles enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    'customer',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Profil për përdorues të regjistruar para këtij migrimi:
insert into public.profiles (id, role)
select id, 'customer'
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- MANUAL: cakto administratorin e restorantit:
-- update public.profiles set role = 'restaurant_admin' where id = '<uuid-i-llogarisë>';