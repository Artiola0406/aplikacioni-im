-- Faza 5 (shtesë, idempotent): statuse të reja porosie, courier_id, courier_locations,
-- RLS për korrier/klient/admin, claim_order / set_delivery_status, Realtime.
-- MOS fshin të dhëna. Ekzekuto një herë në SQL Editor (prod) pas migrimeve të Fazës 4.

-- ---------------------------------------------------------------------------
-- Ndihmës: roli korrieri
-- ---------------------------------------------------------------------------
create or replace function public.is_driver()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'driver'
  );
$$;

revoke all on function public.is_driver() from public;
grant execute on function public.is_driver() to authenticated;

-- profiles_role_check: mos prek — tashmë customer | restaurant_admin | driver (Faza 3 / DB prod).

-- ---------------------------------------------------------------------------
-- orders.status: shtatë statuse (emri i constraint: orders_status_check nga porosite_tabelat.sql)
-- ---------------------------------------------------------------------------
alter table public.orders drop constraint if exists orders_status_check;

alter table public.orders
  add constraint orders_status_check
  check (
    status in (
      'pending',
      'confirmed',
      'preparing',
      'ready_for_delivery',
      'on_the_way',
      'delivered',
      'cancelled'
    )
  );

-- ---------------------------------------------------------------------------
-- orders.courier_id
-- ---------------------------------------------------------------------------
alter table public.orders
  add column if not exists courier_id uuid references public.profiles (id) on delete set null;

create index if not exists orders_courier_id_idx on public.orders (courier_id);
create index if not exists orders_ready_for_delivery_idx
  on public.orders (status, courier_id)
  where status = 'ready_for_delivery';

-- ---------------------------------------------------------------------------
-- courier_locations (një rresht për porosi)
-- ---------------------------------------------------------------------------
create table if not exists public.courier_locations (
  order_id uuid primary key references public.orders (id) on delete cascade,
  courier_id uuid not null references public.profiles (id) on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  updated_at timestamptz not null default now()
);

create index if not exists courier_locations_courier_id_idx on public.courier_locations (courier_id);

alter table public.courier_locations enable row level security;

grant select, insert, update on public.courier_locations to authenticated;

-- ---------------------------------------------------------------------------
-- RLS orders: zëvendëson politikën e vjetër të SELECT me tre politika OR
-- ---------------------------------------------------------------------------
drop policy if exists orders_select_own on public.orders;

drop policy if exists orders_select_customer on public.orders;
create policy orders_select_customer
  on public.orders
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists orders_select_admin on public.orders;
create policy orders_select_admin
  on public.orders
  for select
  to authenticated
  using (public.is_restaurant_admin());

drop policy if exists orders_select_courier_claimed on public.orders;
create policy orders_select_courier_claimed
  on public.orders
  for select
  to authenticated
  using (
    public.is_driver()
    and courier_id is not null
    and courier_id = auth.uid()
  );

-- Admin përditësim (si Faza 4)
drop policy if exists orders_update_admin on public.orders;
create policy orders_update_admin
  on public.orders
  for update
  to authenticated
  using (public.is_restaurant_admin())
  with check (public.is_restaurant_admin());

-- Klienti nuk përditëson porosi (asnjë policy UPDATE për klient/korrier — vetëm RPC)

-- ---------------------------------------------------------------------------
-- RLS order_items: korrieri lexon artikujt vetëm për porosinë e marrë
-- (order_items_select nga Faza 4 mbetet për klientin dhe administratorin)
-- ---------------------------------------------------------------------------
drop policy if exists order_items_select_courier on public.order_items;
create policy order_items_select_courier
  on public.order_items
  for select
  to authenticated
  using (
    public.is_driver()
    and exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.courier_id is not null
        and o.courier_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- RLS courier_locations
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
        and o.status in ('on_the_way', 'ready_for_delivery')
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
-- Porosi “gati për dërgesë” pa PII për korrier (para claim)
-- ---------------------------------------------------------------------------
create or replace function public.list_available_delivery_orders()
returns table (
  id uuid,
  total_cents integer,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select o.id, o.total_cents, o.created_at
  from public.orders o
  where o.status = 'ready_for_delivery'
    and o.courier_id is null
    and public.is_driver();
$$;

revoke all on function public.list_available_delivery_orders() from public;
grant execute on function public.list_available_delivery_orders() to authenticated;

-- ---------------------------------------------------------------------------
-- claim_order: korrieri merr porosinë
-- ---------------------------------------------------------------------------
create or replace function public.claim_order(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_driver() then
    raise exception 'Vetëm korrieri mund të marrë porosi.';
  end if;

  update public.orders o
  set
    courier_id = v_uid,
    updated_at = now()
  where o.id = p_order_id
    and o.status = 'ready_for_delivery'
    and o.courier_id is null
  returning o.id into v_id;

  if v_id is null then
    raise exception 'Porosia nuk është e disponueshme për marrje.';
  end if;

  return v_id;
end;
$$;

revoke all on function public.claim_order(uuid) from public;
grant execute on function public.claim_order(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- set_delivery_status: on_the_way | delivered (vetëm korrieri i porosisë)
-- ---------------------------------------------------------------------------
create or replace function public.set_delivery_status(p_order_id uuid, p_new_status text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_current text;
begin
  if v_uid is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_driver() then
    raise exception 'Vetëm korrieri mund të ndryshojë këtë status.';
  end if;
  if p_new_status not in ('on_the_way', 'delivered') then
    raise exception 'Statusi i lejuar: on_the_way ose delivered.';
  end if;

  select o.status into v_current
  from public.orders o
  where o.id = p_order_id
    and o.courier_id = v_uid
  for update;

  if v_current is null then
    raise exception 'Porosia nuk u gjet ose nuk të takon ty.';
  end if;

  if p_new_status = 'on_the_way' and v_current <> 'ready_for_delivery' then
    raise exception 'Porosia duhet të jetë ready_for_delivery për të nisur dërgesën.';
  end if;

  if p_new_status = 'delivered' and v_current <> 'on_the_way' then
    raise exception 'Porosia duhet të jetë on_the_way për të shënuar dorëzimin.';
  end if;

  update public.orders o
  set status = p_new_status, updated_at = now()
  where o.id = p_order_id
    and o.courier_id = v_uid
  returning o.id into v_id;

  return v_id;
end;
$$;

revoke all on function public.set_delivery_status(uuid, text) from public;
grant execute on function public.set_delivery_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Trigger: klienti (dhe jo-admin) nuk ndryshon status/total/courier_id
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
    then
      raise exception 'Klienti nuk mund të ndryshojë këto fusha të porosisë.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_block_customer_sensitive_update_trg on public.orders;
create trigger orders_block_customer_sensitive_update_trg
  before update on public.orders
  for each row
  execute function public.orders_block_customer_sensitive_update();

-- ---------------------------------------------------------------------------
-- Realtime: orders + courier_locations (idempotent)
-- ---------------------------------------------------------------------------
do $realtime$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;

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
    raise notice 'Publikimi supabase_realtime mungon — aktivizoje Realtime nga paneli Supabase për orders dhe courier_locations.';
end;
$realtime$;

-- REPLICA IDENTITY FULL rekomandohet për payload më të plotë në Realtime (idempotent)
alter table public.orders replica identity full;
alter table public.courier_locations replica identity full;

-- PRITET: statuse të reja; courier_id; courier_locations; RLS; RPC claim/list/status; Realtime.