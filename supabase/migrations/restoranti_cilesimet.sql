-- Cilësimet e restorantit: RLS lexim + RPC përditësimi (vetëm admin).
-- Ekzekuto manualisht në Supabase Dashboard → SQL Editor (një herë).

create table if not exists public.restaurant_settings (
  id integer primary key default 1,
  name text not null,
  phone text not null,
  address text not null,
  hours_text text not null,
  is_open boolean not null default true,
  constraint restaurant_settings_id_check check (id = 1)
);

insert into public.restaurant_settings (id, name, phone, address, hours_text, is_open)
values (1, 'Porosia', '044000000', '[Adresa], Skenderaj', '09:00 - 23:00', true)
on conflict (id) do nothing;

grant select on public.restaurant_settings to anon, authenticated;

alter table public.restaurant_settings enable row level security;

drop policy if exists restaurant_settings_select on public.restaurant_settings;
create policy restaurant_settings_select
  on public.restaurant_settings for select
  to anon, authenticated
  using (true);

create or replace function public.admin_update_restaurant_settings(
  p_name text,
  p_phone text,
  p_address text,
  p_hours_text text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_phone text;
  v_address text;
  v_hours text;
begin
  if auth.uid() is null then
    raise exception 'RESTAURANT_UPDATE_FORBIDDEN';
  end if;
  if not public.is_restaurant_admin() then
    raise exception 'RESTAURANT_UPDATE_FORBIDDEN';
  end if;

  v_name := btrim(coalesce(p_name, ''));
  if char_length(v_name) < 2 then
    raise exception 'INVALID_NAME';
  end if;

  v_phone := regexp_replace(btrim(coalesce(p_phone, '')), '\D', '', 'g');
  if v_phone !~ '^(043|044|045|048|049)[0-9]{6}$' then
    raise exception 'INVALID_PHONE';
  end if;

  v_address := btrim(coalesce(p_address, ''));
  if char_length(v_address) < 5 then
    raise exception 'INVALID_ADDRESS';
  end if;

  v_hours := btrim(coalesce(p_hours_text, ''));
  if char_length(v_hours) < 3 then
    raise exception 'INVALID_HOURS';
  end if;

  update public.restaurant_settings rs
  set
    name = v_name,
    phone = v_phone,
    address = v_address,
    hours_text = v_hours
  where rs.id = 1;

  if not found then
    raise exception 'SETTINGS_NOT_FOUND';
  end if;
end;
$$;

revoke all on function public.admin_update_restaurant_settings(text, text, text, text) from public, anon, authenticated;
grant execute on function public.admin_update_restaurant_settings(text, text, text, text) to authenticated;