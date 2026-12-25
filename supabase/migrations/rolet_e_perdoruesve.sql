-- A9 — email në profiles, RPC set_user_role (vetëm restaurant_admin).
-- Ekzekuto manualisht në Supabase Dashboard → SQL Editor (mos e ekzekuto dy herë pa nevojë).

alter table public.profiles
  add column if not exists email text;

update public.profiles as profile
set email = auth_user.email
from auth.users as auth_user
where auth_user.id = profile.id
  and (profile.email is null or profile.email is distinct from auth_user.email);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, phone, email)
  values (
    new.id,
    'customer',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), ''),
    new.email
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

-- Versioni i porosite_dhe_restoranti_zgjerimi.sql ka parametra dhe tip kthimi tjetër.
drop function if exists public.set_user_role(text, text);

create or replace function public.set_user_role(p_email text, p_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
  v_user_id uuid;
  v_current_role text;
begin
  if not public.is_restaurant_admin() then
    raise exception 'ROLE_CHANGE_FORBIDDEN';
  end if;

  v_email := lower(btrim(coalesce(p_email, '')));
  if v_email = '' then
    raise exception 'INVALID_EMAIL';
  end if;

  if p_role is null or p_role not in ('customer', 'driver') then
    raise exception 'INVALID_ROLE';
  end if;

  select id
  into v_user_id
  from auth.users
  where lower(email) = v_email
  limit 1;

  if v_user_id is null then
    raise exception 'USER_NOT_FOUND';
  end if;

  select role
  into v_current_role
  from public.profiles
  where id = v_user_id;

  if v_current_role is null then
    raise exception 'USER_NOT_FOUND';
  end if;

  if v_current_role = 'restaurant_admin' then
    raise exception 'USER_IS_ADMIN';
  end if;

  if p_role = 'driver' and v_current_role = 'driver' then
    raise exception 'ALREADY_DRIVER';
  end if;

  if p_role = 'customer' and v_current_role <> 'driver' then
    raise exception 'NOT_A_DRIVER';
  end if;

  update public.profiles
  set role = p_role
  where id = v_user_id;
end;
$$;

revoke all on function public.set_user_role(text, text) from public, anon;
grant execute on function public.set_user_role(text, text) to authenticated;