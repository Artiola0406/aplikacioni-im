-- Phase 4 — Hapi 1: profilet (nëse mungojnë) dhe funksioni i rolit të administratorit.
-- Ekzekuto PAS migrimeve të Fazës 3. Mos e ekzekuto dy herë pa nevojë.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer'
    check (role in ('customer', 'restaurant_admin')),
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_restaurant_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'restaurant_admin'
  );
$$;

grant execute on function public.is_restaurant_admin() to authenticated;
grant execute on function public.is_restaurant_admin() to anon;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid() or public.is_restaurant_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );