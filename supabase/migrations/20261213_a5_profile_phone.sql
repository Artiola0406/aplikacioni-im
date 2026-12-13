-- A5 — profili regjistron telefonin dhe lejon ndryshimin e vetëm fushave të profilit.

alter table public.profiles
  add column if not exists phone text,
  add column if not exists default_address text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and conname = 'profiles_phone_length_check'
  ) then
    alter table public.profiles
      add constraint profiles_phone_length_check
      check (phone is null or char_length(phone) <= 20);
  end if;
end
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    'customer',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    nullif(btrim(new.raw_user_meta_data ->> 'phone'), '')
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

update public.profiles as profile
set phone = nullif(btrim(auth_user.raw_user_meta_data ->> 'phone'), '')
from auth.users as auth_user
where auth_user.id = profile.id
  and profile.phone is null
  and nullif(btrim(auth_user.raw_user_meta_data ->> 'phone'), '') is not null
  and char_length(btrim(auth_user.raw_user_meta_data ->> 'phone')) <= 20;

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select profile.role from public.profiles as profile where profile.id = auth.uid())
  );

revoke update on public.profiles from public, anon, authenticated;
grant update (full_name, phone, default_address) on public.profiles to authenticated;
