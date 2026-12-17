-- Admin përditëson emrin dhe telefonin e korrierit (vetëm role = driver).
-- Ekzekuto manualisht në Supabase Dashboard → SQL Editor (një herë).

create or replace function public.admin_update_driver_profile(
  p_profile_id uuid,
  p_full_name text,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_name text;
  v_phone text;
begin
  if auth.uid() is null then
    raise exception 'DRIVER_UPDATE_FORBIDDEN';
  end if;
  if not public.is_restaurant_admin() then
    raise exception 'DRIVER_UPDATE_FORBIDDEN';
  end if;

  if p_profile_id is null then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  select p.role
    into v_role
  from public.profiles p
  where p.id = p_profile_id;

  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;
  if v_role <> 'driver' then
    raise exception 'NOT_A_DRIVER';
  end if;

  v_name := nullif(btrim(coalesce(p_full_name, '')), '');
  if v_name is not null and char_length(v_name) < 2 then
    raise exception 'INVALID_NAME';
  end if;

  v_phone := regexp_replace(btrim(coalesce(p_phone, '')), '\D', '', 'g');
  if v_phone = '' then
    v_phone := null;
  elsif v_phone !~ '^(043|044|045|048|049)[0-9]{6}$' then
    raise exception 'INVALID_PHONE';
  end if;

  update public.profiles p
  set
    full_name = v_name,
    phone = v_phone
  where p.id = p_profile_id
    and p.role = 'driver';
end;
$$;

revoke all on function public.admin_update_driver_profile(uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_update_driver_profile(uuid, text, text) to authenticated;