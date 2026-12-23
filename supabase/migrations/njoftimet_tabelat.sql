-- Njoftimet (N2) — push_tokens, notifications, ndihmësit krijo_njoftim / njofto_rolin.
-- Idempotent. Ekzekuto një herë në Supabase SQL Editor (pas porosite_krijimi, korrieret_dhe_statuset, porosite_dhe_restoranti_zgjerimi, lokacioni.sql në migrations/).
-- MOS ekzekuto nga aplikacioni.
--
-- Klientët nuk insertojnë te notifications (vetëm trigger-at përmes SECURITY DEFINER).
-- Kanalet: porosi-te-reja, dergesa, statusi-porosise, informim (vlera tekst në kolonën channel).

-- ---------------------------------------------------------------------------
-- 1) push_tokens
-- ---------------------------------------------------------------------------
create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  token text not null unique,
  platform text not null check (platform in ('android', 'ios')),
  device_name text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists push_tokens_user_id_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

grant select, insert, update, delete on public.push_tokens to authenticated;

drop policy if exists push_tokens_select_own on public.push_tokens;
create policy push_tokens_select_own
  on public.push_tokens
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists push_tokens_insert_own on public.push_tokens;
create policy push_tokens_insert_own
  on public.push_tokens
  for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists push_tokens_update_own on public.push_tokens;
create policy push_tokens_update_own
  on public.push_tokens
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists push_tokens_delete_own on public.push_tokens;
create policy push_tokens_delete_own
  on public.push_tokens
  for delete
  to authenticated
  using (user_id = auth.uid());

create or replace function public.push_tokens_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists push_tokens_set_updated_at_trg on public.push_tokens;
create trigger push_tokens_set_updated_at_trg
  before update on public.push_tokens
  for each row
  execute function public.push_tokens_set_updated_at();

-- ---------------------------------------------------------------------------
-- 2) notifications
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  order_id uuid null references public.orders (id) on delete cascade,
  channel text not null default 'informim',
  dedupe_key text null unique,
  read_at timestamptz null,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;

alter table public.notifications enable row level security;

grant select, delete on public.notifications to authenticated;
revoke insert on public.notifications from public, anon, authenticated;
revoke update on public.notifications from public, anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

drop policy if exists notifications_select_own on public.notifications;
create policy notifications_select_own
  on public.notifications
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_delete_own on public.notifications;
create policy notifications_delete_own
  on public.notifications
  for delete
  to authenticated
  using (user_id = auth.uid());

drop policy if exists notifications_update_read_at on public.notifications;
create policy notifications_update_read_at
  on public.notifications
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- INSERT: pa policy për authenticated — vetëm funksionet SECURITY DEFINER (trigger-at).

-- ---------------------------------------------------------------------------
-- 3) Realtime: notifications në publikim (vetëm nëse mungon)
-- ---------------------------------------------------------------------------
do $realtime$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
exception
  when undefined_object then
    raise notice 'Publikimi supabase_realtime mungon — aktivizoje Realtime nga paneli Supabase për notifications.';
end;
$realtime$;

alter table public.notifications replica identity full;

-- ---------------------------------------------------------------------------
-- 4) profiles.notifications_enabled
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists notifications_enabled boolean not null default true;

grant update (notifications_enabled) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 4b) Edge Function send-push (service_role — jashtë klientit; tej RLS)
-- ---------------------------------------------------------------------------
grant select (id, notifications_enabled) on public.profiles to service_role;
grant select, delete on public.push_tokens to service_role;

-- ---------------------------------------------------------------------------
-- 5) Funksione ndihmëse (vetëm trigger-at / owner — jo klientët)
-- ---------------------------------------------------------------------------
create or replace function public.krijo_njoftim(
  p_user_id uuid,
  p_type text,
  p_title text,
  p_body text,
  p_data jsonb default '{}'::jsonb,
  p_order_id uuid default null,
  p_channel text default 'informim',
  p_dedupe text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_enabled boolean;
begin
  select coalesce(p.notifications_enabled, true)
  into v_enabled
  from public.profiles p
  where p.id = p_user_id;

  if not found then
    v_enabled := true;
  end if;

  if not v_enabled then
    return null;
  end if;

  insert into public.notifications (
    user_id,
    type,
    title,
    body,
    data,
    order_id,
    channel,
    dedupe_key
  )
  values (
    p_user_id,
    p_type,
    p_title,
    p_body,
    coalesce(p_data, '{}'::jsonb),
    p_order_id,
    coalesce(nullif(btrim(p_channel), ''), 'informim'),
    nullif(btrim(p_dedupe), '')
  )
  on conflict (dedupe_key) do nothing
  returning id into v_id;

  return v_id;
exception
  when others then
    return null;
end;
$$;

create or replace function public.njofto_rolin(
  p_role text,
  p_type text,
  p_title text,
  p_body text,
  p_data jsonb default '{}'::jsonb,
  p_order_id uuid default null,
  p_channel text default 'informim',
  p_dedupe text default null,
  p_exclude_user_id uuid default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
  v_profile record;
  v_dedupe text;
begin
  if p_role is null or btrim(p_role) = '' then
    return 0;
  end if;

  for v_profile in
    select p.id
    from public.profiles p
    where p.role = p_role
      and (p_exclude_user_id is null or p.id <> p_exclude_user_id)
  loop
    v_dedupe := null;
    if nullif(btrim(p_dedupe), '') is not null then
      v_dedupe := btrim(p_dedupe) || ':' || v_profile.id::text;
    end if;

    if public.krijo_njoftim(
      v_profile.id,
      p_type,
      p_title,
      p_body,
      p_data,
      p_order_id,
      p_channel,
      v_dedupe
    ) is not null then
      v_count := v_count + 1;
    end if;
  end loop;

  return v_count;
exception
  when others then
    return v_count;
end;
$$;

revoke all on function public.krijo_njoftim(uuid, text, text, text, jsonb, uuid, text, text)
  from public, anon, authenticated;

revoke all on function public.njofto_rolin(text, text, text, text, jsonb, uuid, text, text, uuid)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Verifikim (pas ekzekutimit)
-- ---------------------------------------------------------------------------
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('push_tokens', 'notifications')
order by table_name, ordinal_position;

select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('push_tokens', 'notifications')
order by tablename, indexname;

select policyname, cmd, roles::text
from pg_policies
where schemaname = 'public'
  and tablename in ('push_tokens', 'notifications')
order by tablename, policyname;

select column_name, column_default, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
  and column_name = 'notifications_enabled';

select pubname, schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
  and tablename = 'notifications';

select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as args,
  p.prosecdef as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('krijo_njoftim', 'njofto_rolin')
order by p.proname;

select grantee, privilege_type, column_name
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'notifications'
  and grantee = 'authenticated'
order by privilege_type, column_name;

-- ---------------------------------------------------------------------------
-- Rollback (ekzekuto vetëm nëse duhet të kthehet migrimi; rend i kundërt)
-- ---------------------------------------------------------------------------
/*
revoke all on function public.njofto_rolin(text, text, text, text, jsonb, uuid, text, text, uuid)
  from public, anon, authenticated;
revoke all on function public.krijo_njoftim(uuid, text, text, text, jsonb, uuid, text, text)
  from public, anon, authenticated;

drop function if exists public.njofto_rolin(text, text, text, text, jsonb, uuid, text, text, uuid);
drop function if exists public.krijo_njoftim(uuid, text, text, text, jsonb, uuid, text, text);

revoke select (id, notifications_enabled) on public.profiles from service_role;
revoke select, delete on public.push_tokens from service_role;

revoke update (notifications_enabled) on public.profiles from authenticated;
alter table public.profiles drop column if exists notifications_enabled;

alter table public.notifications replica identity default;

do $realtime_rb$
begin
  alter publication supabase_realtime drop table public.notifications;
exception
  when undefined_object then null;
  when undefined_table then null;
end;
$realtime_rb$;

drop policy if exists notifications_update_read_at on public.notifications;
drop policy if exists notifications_delete_own on public.notifications;
drop policy if exists notifications_select_own on public.notifications;

revoke all on table public.notifications from authenticated;
drop table if exists public.notifications;

drop trigger if exists push_tokens_set_updated_at_trg on public.push_tokens;
drop function if exists public.push_tokens_set_updated_at();

drop policy if exists push_tokens_delete_own on public.push_tokens;
drop policy if exists push_tokens_update_own on public.push_tokens;
drop policy if exists push_tokens_insert_own on public.push_tokens;
drop policy if exists push_tokens_select_own on public.push_tokens;

revoke all on table public.push_tokens from authenticated;
drop table if exists public.push_tokens;
*/