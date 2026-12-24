-- Token-at push: vetëm token Expo, dhe pajisja i takon llogarisë që është e kyçur tani.
--   1) Fshin token-at që nuk janë Expo (token-a FCM të ruajtur gabimisht; Expo Push nuk i pranon).
--   2) Nuk lejon më ruajtjen e tyre (vlen edhe për APK-në e vjetër).
--   3) register_push_token: ia kalon token-in e pajisjes përdoruesit aktual.
--      Upsert-i direkt dështonte nga RLS kur token-i i takonte llogarisë së mëparshme.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS porosite_lirimi_nga_korrieri.sql (26).

delete from public.push_tokens
where token !~ '^(ExponentPushToken|ExpoPushToken)\[.+\]$';

alter table public.push_tokens drop constraint if exists push_tokens_format_expo_check;
alter table public.push_tokens
  add constraint push_tokens_format_expo_check
  check (token ~ '^(ExponentPushToken|ExpoPushToken)\[.+\]$');

create or replace function public.register_push_token(
  p_token text,
  p_platform text,
  p_device_name text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_token text := btrim(coalesce(p_token, ''));
begin
  if v_user_id is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if v_token !~ '^(ExponentPushToken|ExpoPushToken)\[.+\]$' then
    raise exception 'INVALID_PUSH_TOKEN';
  end if;
  if p_platform is null or p_platform not in ('android', 'ios') then
    raise exception 'INVALID_PLATFORM';
  end if;

  insert into public.push_tokens (user_id, token, platform, device_name, enabled, last_seen_at)
  values (v_user_id, v_token, p_platform, nullif(btrim(coalesce(p_device_name, '')), ''), true, now())
  on conflict (token) do update
  set user_id = excluded.user_id,
      platform = excluded.platform,
      device_name = excluded.device_name,
      enabled = true,
      last_seen_at = now();
end;
$$;

revoke all on function public.register_push_token(text, text, text) from public, anon, authenticated;
grant execute on function public.register_push_token(text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Verifikim — PRITET: funksioni = 1, rregulli_formatit = 1, tokena_te_gabuar = 0
-- ---------------------------------------------------------------------------
select
  (select count(*) from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'register_push_token') as funksioni,
  (select count(*) from pg_constraint
    where conrelid = 'public.push_tokens'::regclass
      and conname = 'push_tokens_format_expo_check') as rregulli_formatit,
  (select count(*) from public.push_tokens
    where token !~ '^(ExponentPushToken|ExpoPushToken)\[.+\]$') as tokena_te_gabuar;
