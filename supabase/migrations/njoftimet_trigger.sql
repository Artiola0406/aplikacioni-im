-- Njoftimet (N2) — trigger-at mbi orders → notifications përmes krijo_njoftim / njofto_rolin.
-- Idempotent. Ekzekuto në Supabase SQL Editor PAS supabase/migrations/njoftimet_tabelat.sql.
-- MOS ekzekuto nga aplikacioni.
-- Çdo trigger: SECURITY DEFINER + EXCEPTION që të mos prishë transaksionin e porosisë.
-- data jsonb: vetëm { orderId, type, status } — pa PII.

-- ---------------------------------------------------------------------------
-- Ndihmës (vetëm trigger-at)
-- ---------------------------------------------------------------------------
create or replace function public.njoftim_kodi_porosise(p_order_id uuid)
returns text
language sql
immutable
parallel safe
set search_path = public
as $$
  select '#' || upper(substring(p_order_id::text, 1, 6));
$$;

create or replace function public.njoftim_format_total(p_cents integer)
returns text
language sql
immutable
parallel safe
set search_path = public
as $$
  select to_char(coalesce(p_cents, 0) / 100.0, 'FM9990.00') || ' €';
$$;

create or replace function public.njoftim_fulfillment_label(p_fulfillment_type text)
returns text
language sql
immutable
parallel safe
set search_path = public
as $$
  select case
    when p_fulfillment_type = 'pickup' then 'Marrje'
    else 'Dërgesë'
  end;
$$;

create or replace function public.njoftim_pakodata(
  p_order_id uuid,
  p_type text,
  p_status text
)
returns jsonb
language sql
immutable
parallel safe
set search_path = public
as $$
  select jsonb_build_object(
    'orderId', p_order_id,
    'type', p_type,
    'status', p_status
  );
$$;

revoke all on function public.njoftim_kodi_porosise(uuid) from public, anon, authenticated;
revoke all on function public.njoftim_format_total(integer) from public, anon, authenticated;
revoke all on function public.njoftim_fulfillment_label(text) from public, anon, authenticated;
revoke all on function public.njoftim_pakodata(uuid, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- A) AFTER INSERT ON orders → restaurant_admin
-- ---------------------------------------------------------------------------
create or replace function public.njoftim_trg_order_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kod text;
  v_total text;
  v_lloji text;
begin
  v_kod := public.njoftim_kodi_porosise(new.id);
  v_total := public.njoftim_format_total(new.total_cents);
  v_lloji := public.njoftim_fulfillment_label(new.fulfillment_type);

  perform public.njofto_rolin(
    'restaurant_admin',
    'order_new',
    'Porosi e re ' || v_kod,
    'Totali: ' || v_total || ' · ' || v_lloji,
    public.njoftim_pakodata(new.id, 'order_new', new.status),
    new.id,
    'porosi-te-reja',
    new.id::text || ':insert'
  );

  return new;
exception
  when others then
    raise warning 'njoftim_trg_order_insert (order %): %', new.id, sqlerrm;
    return new;
end;
$$;

drop trigger if exists orders_njoftim_after_insert_trg on public.orders;
create trigger orders_njoftim_after_insert_trg
  after insert on public.orders
  for each row
  execute function public.njoftim_trg_order_insert();

-- ---------------------------------------------------------------------------
-- B) AFTER UPDATE OF status → klient / korrier / admin (sipas statusit)
-- ---------------------------------------------------------------------------
create or replace function public.njoftim_trg_order_status_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kod text;
  v_dedupe text;
  v_actor uuid;
  v_data jsonb;
  v_title text;
  v_body text;
begin
  if old.status is not distinct from new.status then
    return new;
  end if;

  v_kod := public.njoftim_kodi_porosise(new.id);
  v_dedupe := new.id::text || ':' || new.status;
  v_actor := auth.uid();

  case new.status
    when 'preparing' then
      v_data := public.njoftim_pakodata(new.id, 'order_status', new.status);
      perform public.krijo_njoftim(
        new.user_id,
        'order_status',
        'Porosi ' || v_kod,
        'Porosia është në përgatitje.',
        v_data,
        new.id,
        'statusi-porosise',
        v_dedupe
      );

    when 'ready_for_delivery' then
      v_data := public.njoftim_pakodata(new.id, 'order_status', new.status);
      if new.fulfillment_type = 'pickup' then
        perform public.krijo_njoftim(
          new.user_id,
          'order_status',
          'Gati për marrje ' || v_kod,
          'Porosia është gati. Mund ta marrësh në restorant.',
          v_data,
          new.id,
          'statusi-porosise',
          v_dedupe
        );
      else
        perform public.krijo_njoftim(
          new.user_id,
          'order_status',
          'Porosi ' || v_kod,
          'Porosia është gati dhe po pret korrierin.',
          v_data,
          new.id,
          'statusi-porosise',
          v_dedupe
        );

        perform public.njofto_rolin(
          'driver',
          'courier_new_order',
          'Dërgesë e re ' || v_kod,
          'Porosi e gatshme për marrje nga paneli i korrierit.',
          public.njoftim_pakodata(new.id, 'courier_new_order', new.status),
          new.id,
          'dergesa',
          v_dedupe,
          v_actor
        );
      end if;

    when 'on_the_way' then
      v_data := public.njoftim_pakodata(new.id, 'order_status', new.status);
      if new.user_id is distinct from v_actor then
        perform public.krijo_njoftim(
          new.user_id,
          'order_status',
          'Në rrugë ' || v_kod,
          'Korrieri është në rrugë. Hape gjurmimin në aplikacion.',
          v_data,
          new.id,
          'statusi-porosise',
          v_dedupe
        );
      end if;

      perform public.njofto_rolin(
        'restaurant_admin',
        'order_status',
        'Në rrugë ' || v_kod,
        'Korrieri nisi dërgesën.',
        v_data,
        new.id,
        'informim',
        v_dedupe,
        v_actor
      );

    when 'delivered' then
      v_data := public.njoftim_pakodata(new.id, 'order_status', new.status);
      if new.fulfillment_type = 'pickup' then
        v_body := 'Porosia u mor me sukses.';
        v_title := 'E marrë ' || v_kod;
      else
        v_body := 'Porosia u dorëzua me sukses.';
        v_title := 'E dorëzuar ' || v_kod;
      end if;

      if new.user_id is distinct from v_actor then
        perform public.krijo_njoftim(
          new.user_id,
          'order_status',
          v_title,
          v_body,
          v_data,
          new.id,
          'statusi-porosise',
          v_dedupe
        );
      end if;

      perform public.njofto_rolin(
        'restaurant_admin',
        'order_status',
        'E përfunduar ' || v_kod,
        v_body,
        v_data,
        new.id,
        'informim',
        v_dedupe,
        v_actor
      );

    when 'cancelled' then
      v_data := public.njoftim_pakodata(new.id, 'order_status', new.status);

      if v_actor is not null and v_actor = new.user_id then
        perform public.njofto_rolin(
          'restaurant_admin',
          'order_status',
          'E anuluar ' || v_kod,
          'Klienti e anuloi porosinë.',
          v_data,
          new.id,
          'informim',
          v_dedupe,
          v_actor
        );
      else
        if new.user_id is distinct from v_actor then
          perform public.krijo_njoftim(
            new.user_id,
            'order_status',
            'E anuluar ' || v_kod,
            'Restoranti e anuloi porosinë.',
            v_data,
            new.id,
            'statusi-porosise',
            v_dedupe
          );
        end if;
      end if;

      if new.courier_id is not null
         and new.courier_id is distinct from v_actor
         and new.courier_id is distinct from new.user_id
      then
        perform public.krijo_njoftim(
          new.courier_id,
          'order_status',
          'E anuluar ' || v_kod,
          'Porosia u anulua.',
          v_data,
          new.id,
          'dergesa',
          v_dedupe || ':courier'
        );
      end if;

    else
      null;
  end case;

  return new;
exception
  when others then
    raise warning 'njoftim_trg_order_status_update (order %, status %): %',
      new.id, new.status, sqlerrm;
    return new;
end;
$$;

drop trigger if exists orders_njoftim_after_update_status_trg on public.orders;
create trigger orders_njoftim_after_update_status_trg
  after update of status on public.orders
  for each row
  when (old.status is distinct from new.status)
  execute function public.njoftim_trg_order_status_update();

-- ---------------------------------------------------------------------------
-- C) AFTER UPDATE OF courier_id (null → vlerë) → admin
-- ---------------------------------------------------------------------------
create or replace function public.njoftim_trg_order_courier_id_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kod text;
  v_dedupe text;
  v_actor uuid;
begin
  if old.courier_id is not null or new.courier_id is null then
    return new;
  end if;

  v_kod := public.njoftim_kodi_porosise(new.id);
  v_dedupe := new.id::text || ':courier_claim';
  v_actor := auth.uid();

  perform public.njofto_rolin(
    'restaurant_admin',
    'order_status',
    'Korrieri e mori ' || v_kod,
    'Korrieri e mori porosinë.',
    public.njoftim_pakodata(new.id, 'order_status', new.status),
    new.id,
    'informim',
    v_dedupe,
    v_actor
  );

  return new;
exception
  when others then
    raise warning 'njoftim_trg_order_courier_id_update (order %): %', new.id, sqlerrm;
    return new;
end;
$$;

drop trigger if exists orders_njoftim_after_update_courier_id_trg on public.orders;
create trigger orders_njoftim_after_update_courier_id_trg
  after update of courier_id on public.orders
  for each row
  when (old.courier_id is null and new.courier_id is not null)
  execute function public.njoftim_trg_order_courier_id_update();

revoke all on function public.njoftim_trg_order_insert() from public, anon, authenticated;
revoke all on function public.njoftim_trg_order_status_update() from public, anon, authenticated;
revoke all on function public.njoftim_trg_order_courier_id_update() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Verifikim (pas ekzekutimit)
-- ---------------------------------------------------------------------------
select
  t.tgname as trigger_name,
  c.relname as table_name,
  p.proname as function_name,
  p.prosecdef as security_definer,
  pg_get_triggerdef(t.oid, true) as trigger_def
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_proc p on p.oid = t.tgfoid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'orders'
  and not t.tgisinternal
  and t.tgname like 'orders_njoftim_%'
order by t.tgname;

select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as args,
  p.prosecdef as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname like 'njoftim_%'
order by p.proname;

-- ---------------------------------------------------------------------------
-- Test manual (komente) — simulon ndryshime statusi; PËRDITËSO uuid-t nga DB-ja jote.
-- Ekzekuto një seksion në fillim të transaksionit; në fund ROLLBACK.
-- ---------------------------------------------------------------------------
/*
begin;

-- Zëvendëso me një porosi dërgese reale (status pending) dhe user_id të klientit.
-- select id, user_id, status, fulfillment_type from public.orders order by created_at desc limit 5;

-- \set test_order_id '00000000-0000-0000-0000-000000000001'

-- 1) Përgatitje
update public.orders
set status = 'preparing', updated_at = now()
where id = :'test_order_id'::uuid;

select type, channel, title, body, data, dedupe_key
from public.notifications
where order_id = :'test_order_id'::uuid
order by created_at desc
limit 10;

-- 2) Gati për dërgesë (klient + korrierë)
update public.orders
set status = 'ready_for_delivery', updated_at = now()
where id = :'test_order_id'::uuid;

-- 3) Korrier merr (courier_id) — admin informim
-- update public.orders set courier_id = '<uuid-korrieri>', updated_at = now() where id = :'test_order_id'::uuid;

-- 4) Në rrugë
update public.orders
set status = 'on_the_way', updated_at = now()
where id = :'test_order_id'::uuid;

-- 5) Dorëzuar
update public.orders
set status = 'delivered', updated_at = now()
where id = :'test_order_id'::uuid;

-- Kontrollo që data nuk përmban fusha shtesë:
select distinct jsonb_object_keys(data) as data_keys
from public.notifications
where order_id = :'test_order_id'::uuid;

rollback;
*/

-- ---------------------------------------------------------------------------
-- Rollback (vetëm nëse hiqen trigger-at N2; mos prek njoftimet_tabelat.sql)
-- ---------------------------------------------------------------------------
/*
drop trigger if exists orders_njoftim_after_update_courier_id_trg on public.orders;
drop trigger if exists orders_njoftim_after_update_status_trg on public.orders;
drop trigger if exists orders_njoftim_after_insert_trg on public.orders;

drop function if exists public.njoftim_trg_order_courier_id_update();
drop function if exists public.njoftim_trg_order_status_update();
drop function if exists public.njoftim_trg_order_insert();

drop function if exists public.njoftim_pakodata(uuid, text, text);
drop function if exists public.njoftim_fulfillment_label(text);
drop function if exists public.njoftim_format_total(integer);
drop function if exists public.njoftim_kodi_porosise(uuid);
*/