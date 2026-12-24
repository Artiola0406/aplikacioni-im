-- Kufijtë e porosive, me trigger para INSERT-it (create_order nuk ndryshon):
--   1) më së shumti 3 porosi 'pending' njëkohësisht për përdorues;
--   2) emri deri 100 karaktere, adresa dhe udhëzimet deri 300.
-- Porositë ekzistuese nuk preken.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS njoftimet_token_pajisjes.sql (27).

create or replace function public.orders_kontrollo_kufijte()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ne_pritje integer;
begin
  if char_length(new.customer_name) > 100 then
    raise exception 'Emri nuk mund të jetë më i gjatë se 100 karaktere.';
  end if;
  if char_length(new.delivery_address) > 300 then
    raise exception 'Adresa nuk mund të jetë më e gjatë se 300 karaktere.';
  end if;
  if char_length(new.delivery_instructions) > 300 then
    raise exception 'Udhëzimet nuk mund të jenë më të gjata se 300 karaktere.';
  end if;

  if new.status = 'pending' then
    -- Dy porosi të njëkohshme të të njëjtit përdorues numërohen njëra pas tjetrës.
    perform pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('porosite_pending:' || new.user_id::text, 0)
    );

    select count(*)
      into v_ne_pritje
    from public.orders o
    where o.user_id = new.user_id
      and o.status = 'pending';

    if v_ne_pritje >= 3 then
      raise exception 'Ke tashmë 3 porosi në pritje. Prit që restoranti ta pranojë njërën, ose anuloje.';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.orders_kontrollo_kufijte() from public, anon, authenticated;

drop trigger if exists orders_kontrollo_kufijte_trg on public.orders;
create trigger orders_kontrollo_kufijte_trg
  before insert on public.orders
  for each row
  execute function public.orders_kontrollo_kufijte();

-- ---------------------------------------------------------------------------
-- Verifikim — PRITET: funksioni = 1, triggeri = 1
-- ---------------------------------------------------------------------------
select
  (select count(*) from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'orders_kontrollo_kufijte') as funksioni,
  (select count(*) from pg_trigger
    where tgrelid = 'public.orders'::regclass
      and tgname = 'orders_kontrollo_kufijte_trg') as triggeri;
