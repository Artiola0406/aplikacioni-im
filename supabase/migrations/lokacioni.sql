-- Lokacioni / harta — idempotent. Ekzekuto një herë në Supabase SQL Editor (pas porosite_krijimi, korrieret_dhe_statuset, porosite_dhe_restoranti_zgjerimi.sql në migrations/).
-- MOS ekzekuto nga aplikacioni. MOS rikrijo public.courier_locations.
--
-- Kufijtë e Kosovës (CHECK për koordinata):
--   west 19.95, south 41.80, east 21.85, north 43.32
--
-- Mos prek: courier_locations CREATE TABLE; policy të tjera courier_locations (përveç insert_courier);
-- profiles.default_address / phone; orders RLS SELECT ekzistuese.
-- orders.delivery_address ekziston nga porosite_tabelat (nullable për pickup nga porosite_dhe_restoranti_zgjerimi).

-- ---------------------------------------------------------------------------
-- 1) orders: koordinata dhe adresa e dorëzimit
-- ---------------------------------------------------------------------------
alter table public.orders
  add column if not exists delivery_lat double precision,
  add column if not exists delivery_lng double precision,
  add column if not exists delivery_address text;

alter table public.orders drop constraint if exists orders_delivery_coords_kosovo_check;

alter table public.orders
  add constraint orders_delivery_coords_kosovo_check
  check (
  (delivery_lat is null and delivery_lng is null)
  or (
    delivery_lat between 41.80 and 43.32
    and delivery_lng between 19.95 and 21.85
  )
);

-- Qasja te delivery_lat/lng/address: mbulohet nga RLS ekzistuese (orders_select_customer,
-- orders_select_admin, orders_select_courier_claimed) — nuk kërkohen policy të reja.

-- ---------------------------------------------------------------------------
-- 2) profiles: adresa e ruajtur me hartë (ndryshe nga default_address)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists saved_lat double precision,
  add column if not exists saved_lng double precision,
  add column if not exists saved_address text;

alter table public.profiles drop constraint if exists profiles_saved_coords_kosovo_check;

alter table public.profiles
  add constraint profiles_saved_coords_kosovo_check
  check (
  (saved_lat is null and saved_lng is null)
  or (
    saved_lat between 41.80 and 43.32
    and saved_lng between 19.95 and 21.85
  )
);

grant update (saved_lat, saved_lng, saved_address) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 3) courier_locations: kolona shtesë (tabela ekziston nga Faza 5)
-- ---------------------------------------------------------------------------
alter table public.courier_locations
  add column if not exists heading double precision,
  add column if not exists speed double precision,
  add column if not exists accuracy double precision;

do $$
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'courier_locations'
      and column_name = 'updated_at'
  ) then
    alter table public.courier_locations
      add column updated_at timestamptz not null default now();
  end if;
end
$$;

-- order_id është PRIMARY KEY — upsert me on conflict (order_id) i mbështetur.

-- Policy INSERT: korrieri shkruan vetëm kur porosia është on_the_way dhe courier_id = auth.uid()
drop policy if exists courier_locations_insert_courier on public.courier_locations;

create policy courier_locations_insert_courier
  on public.courier_locations
  for insert
  to authenticated
  with check (
    courier_id = auth.uid()
    and public.is_driver()
    and exists (
      select 1
      from public.orders o
      where o.id = courier_locations.order_id
        and o.courier_id = auth.uid()
        and o.status = 'on_the_way'
    )
  );

-- Trigger: fshi lokacionin e korrierit kur porosia përfundon ose anulohet
create or replace function public.orders_clear_courier_location_on_terminal_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('delivered', 'cancelled')
    and old.status is distinct from new.status
  then
    delete from public.courier_locations cl
    where cl.order_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_clear_courier_location_trg on public.orders;

create trigger orders_clear_courier_location_trg
  after update of status on public.orders
  for each row
  execute function public.orders_clear_courier_location_on_terminal_status();

-- Realtime (vetëm nëse courier_locations nuk është tashmë në publikim)
do $realtime$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'courier_locations'
  ) then
    alter publication supabase_realtime add table public.courier_locations;
  end if;
exception
  when undefined_object then
    raise notice 'Publikimi supabase_realtime mungon — aktivizoje Realtime nga paneli Supabase për courier_locations.';
end;
$realtime$;

alter table public.courier_locations replica identity full;

-- ---------------------------------------------------------------------------
-- Trigger klienti: mos lejo ndryshim direkt të koordinatave të dorëzimit
-- ---------------------------------------------------------------------------
create or replace function public.orders_block_customer_sensitive_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_restaurant_admin() then
    return new;
  end if;

  if old.user_id = auth.uid() then
    if old.status is distinct from new.status
      or old.total_cents is distinct from new.total_cents
      or old.subtotal_cents is distinct from new.subtotal_cents
      or old.delivery_fee_cents is distinct from new.delivery_fee_cents
      or old.courier_id is distinct from new.courier_id
      or old.customer_phone is distinct from new.customer_phone
      or old.delivery_address is distinct from new.delivery_address
      or old.delivery_lat is distinct from new.delivery_lat
      or old.delivery_lng is distinct from new.delivery_lng
    then
      raise exception 'Klienti nuk mund të ndryshojë këto fusha të porosisë.';
    end if;
  end if;

  return new;
end;
$$;

-- trigger orders_block_customer_sensitive_update_trg ekziston nga Faza 5 — mos e dyfisho

-- ---------------------------------------------------------------------------
-- Verifikim (pas ekzekutimit)
-- ---------------------------------------------------------------------------
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'orders'
  and column_name in ('delivery_lat', 'delivery_lng', 'delivery_address')
order by column_name;

select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'profiles'
  and column_name in ('saved_lat', 'saved_lng', 'saved_address', 'default_address', 'phone')
order by column_name;

select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'courier_locations'
order by ordinal_position;

select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.orders'::regclass
  and conname = 'orders_delivery_coords_kosovo_check';

select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.profiles'::regclass
  and conname = 'profiles_saved_coords_kosovo_check';

select policyname, cmd, roles::text, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'courier_locations'
order by policyname;

select tgname, pg_get_triggerdef(oid) as definition
from pg_trigger
where tgrelid = 'public.orders'::regclass
  and not tgisinternal
  and tgname = 'orders_clear_courier_location_trg';

select pubname, schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
  and tablename = 'courier_locations';

-- ---------------------------------------------------------------------------
-- Rollback (ekzekuto vetëm nëse duhet të kthehet migrimi; rend i kundërt)
-- ---------------------------------------------------------------------------
/*
drop trigger if exists orders_clear_courier_location_trg on public.orders;
drop function if exists public.orders_clear_courier_location_on_terminal_status();

-- Rikthe policy insert të Fazës 5 (lejon edhe ready_for_delivery):
drop policy if exists courier_locations_insert_courier on public.courier_locations;
create policy courier_locations_insert_courier
  on public.courier_locations
  for insert
  to authenticated
  with check (
    courier_id = auth.uid()
    and public.is_driver()
    and exists (
      select 1
      from public.orders o
      where o.id = courier_locations.order_id
        and o.courier_id = auth.uid()
        and o.status in ('on_the_way', 'ready_for_delivery')
    )
  );

alter table public.orders drop constraint if exists orders_delivery_coords_kosovo_check;
alter table public.profiles drop constraint if exists profiles_saved_coords_kosovo_check;

alter table public.orders
  drop column if exists delivery_lat,
  drop column if exists delivery_lng;

alter table public.profiles
  drop column if exists saved_lat,
  drop column if exists saved_lng,
  drop column if exists saved_address;

alter table public.courier_locations
  drop column if exists heading,
  drop column if exists speed,
  drop column if exists accuracy;

-- Rikthe orders_block_customer_sensitive_update pa delivery_lat/lng (kopjo nga korrieret_dhe_statuset.sql).

revoke update (saved_lat, saved_lng, saved_address) on public.profiles from authenticated;
*/