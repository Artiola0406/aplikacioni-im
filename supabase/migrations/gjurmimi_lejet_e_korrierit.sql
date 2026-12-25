-- Rikthen gjurmimin e korrierit: në databazën live mungonin lejet dhe politikat e courier_locations,
-- prandaj korrieri nuk e ruante dot pozicionin dhe klienti nuk e shihte në hartë.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS privatesia_korrieri_dhe_fshirja.sql (29).

alter table public.courier_locations
  add column if not exists heading double precision,
  add column if not exists speed double precision,
  add column if not exists accuracy double precision,
  add column if not exists updated_at timestamptz not null default now();

alter table public.courier_locations enable row level security;
alter table public.courier_locations replica identity full;

revoke all on public.courier_locations from public, anon, authenticated;
grant select, insert, update on public.courier_locations to authenticated;

-- ---------------------------------------------------------------------------
-- Politikat
-- ---------------------------------------------------------------------------
drop policy if exists courier_locations_select_customer on public.courier_locations;
create policy courier_locations_select_customer
  on public.courier_locations
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = courier_locations.order_id
        and o.user_id = auth.uid()
        and o.status = 'on_the_way'
    )
  );

drop policy if exists courier_locations_select_admin on public.courier_locations;
create policy courier_locations_select_admin
  on public.courier_locations
  for select
  to authenticated
  using (public.is_restaurant_admin());

drop policy if exists courier_locations_select_courier on public.courier_locations;
create policy courier_locations_select_courier
  on public.courier_locations
  for select
  to authenticated
  using (courier_id = auth.uid());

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

drop policy if exists courier_locations_update_courier on public.courier_locations;
create policy courier_locations_update_courier
  on public.courier_locations
  for update
  to authenticated
  using (courier_id = auth.uid() and public.is_driver())
  with check (
    courier_id = auth.uid()
    and exists (
      select 1
      from public.orders o
      where o.id = courier_locations.order_id
        and o.courier_id = auth.uid()
        and o.status = 'on_the_way'
    )
  );

-- ---------------------------------------------------------------------------
-- Lokacioni fshihet kur porosia përfundon
-- ---------------------------------------------------------------------------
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

revoke all on function public.orders_clear_courier_location_on_terminal_status()
  from public, anon, authenticated;

drop trigger if exists orders_clear_courier_location_trg on public.orders;
create trigger orders_clear_courier_location_trg
  after update of status on public.orders
  for each row
  execute function public.orders_clear_courier_location_on_terminal_status();

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------
do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'courier_locations'
    )
  then
    alter publication supabase_realtime add table public.courier_locations;
  end if;
end;
$realtime$;

-- ---------------------------------------------------------------------------
-- Verifikim — PRITET: politikat = 5, lejet = true, triggeri = 1, realtime = 1
-- ---------------------------------------------------------------------------
select
  (select count(*) from pg_policies
    where schemaname = 'public' and tablename = 'courier_locations') as politikat,
  has_table_privilege('authenticated', 'public.courier_locations', 'select')
    and has_table_privilege('authenticated', 'public.courier_locations', 'insert')
    and has_table_privilege('authenticated', 'public.courier_locations', 'update') as lejet,
  (select count(*) from pg_trigger
    where tgrelid = 'public.orders'::regclass
      and tgname = 'orders_clear_courier_location_trg') as triggeri,
  (select count(*) from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'courier_locations') as realtime;
