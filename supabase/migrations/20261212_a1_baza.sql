-- A1 baseline repair for the existing Phase 3-5 schema.
-- Run manually in Supabase SQL Editor after reviewing the cloud audit.
-- This migration contains no seed data and does not create courier tracking.

begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'customer',
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists role text not null default 'customer';
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists created_at timestamptz not null default now();

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  ingredients text,
  price numeric(10, 2) not null,
  category text,
  is_available boolean not null default true,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_price_check check (price > 0)
);

alter table public.products add column if not exists description text;
alter table public.products add column if not exists ingredients text;
alter table public.products add column if not exists price numeric(10, 2);
alter table public.products add column if not exists category text;
alter table public.products add column if not exists is_available boolean default true;
alter table public.products add column if not exists image_url text;
alter table public.products add column if not exists created_at timestamptz not null default now();
alter table public.products add column if not exists updated_at timestamptz not null default now();

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  delivery_address text not null,
  delivery_instructions text,
  payment_method text not null default 'cash'
    constraint orders_payment_method_check check (payment_method = 'cash'),
  status text not null default 'pending',
  subtotal_cents integer not null check (subtotal_cents >= 0),
  delivery_fee_cents integer not null check (delivery_fee_cents >= 0),
  total_cents integer not null check (total_cents >= 0),
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  courier_id uuid references public.profiles (id) on delete set null
);

alter table public.orders add column if not exists delivery_instructions text;
alter table public.orders add column if not exists payment_method text not null default 'cash';
alter table public.orders add column if not exists status text not null default 'pending';
alter table public.orders add column if not exists subtotal_cents integer;
alter table public.orders add column if not exists delivery_fee_cents integer;
alter table public.orders add column if not exists total_cents integer;
alter table public.orders add column if not exists idempotency_key text;
alter table public.orders add column if not exists created_at timestamptz not null default now();
alter table public.orders add column if not exists updated_at timestamptz not null default now();
alter table public.orders add column if not exists courier_id uuid references public.profiles (id) on delete set null;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null check (quantity > 0),
  line_total_cents integer not null check (line_total_cents >= 0)
);

alter table public.order_items add column if not exists product_id uuid references public.products (id) on delete set null;
alter table public.order_items add column if not exists product_name text;
alter table public.order_items add column if not exists unit_price_cents integer;
alter table public.order_items add column if not exists quantity integer;
alter table public.order_items add column if not exists line_total_cents integer;

do $$
begin
  if exists (select 1 from public.products where price is null or price <= 0) then
    raise exception 'A1 stopped: products contains missing, zero, or negative prices; correct those rows before rerunning.';
  end if;

  if exists (select 1 from public.orders where status = 'confirmed') then
    raise exception 'A1 stopped: orders contains confirmed rows. Review and transition those orders before removing the legacy status.';
  end if;
end;
$$;

update public.products
set is_available = false
where is_available is null;

alter table public.products alter column price set not null;
alter table public.products alter column is_available set default true;
alter table public.products alter column is_available set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.products'::regclass
      and conname = 'products_price_check'
  ) then
    alter table public.products
      add constraint products_price_check check (price > 0);
  end if;
end;
$$;

alter table public.profiles alter column role set default 'customer';
alter table public.profiles alter column role set not null;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('customer', 'restaurant_admin', 'driver'));

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders
  add constraint orders_status_check
  check (
    status in (
      'pending',
      'preparing',
      'ready_for_delivery',
      'on_the_way',
      'delivered',
      'cancelled'
    )
  );

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.orders'::regclass
      and conname = 'orders_payment_method_check'
  ) then
    alter table public.orders
      add constraint orders_payment_method_check check (payment_method = 'cash');
  end if;
end;
$$;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'products'
      and column_name = 'pronari_id'
  ) then
    alter table public.products alter column pronari_id drop not null;
    alter table public.products alter column pronari_id drop default;
  end if;
end;
$$;

create unique index if not exists orders_user_idempotency_idx
  on public.orders (user_id, idempotency_key)
  where idempotency_key is not null;
create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_courier_id_idx on public.orders (courier_id);
create index if not exists orders_ready_for_delivery_idx
  on public.orders (status, courier_id)
  where status = 'ready_for_delivery';
create index if not exists order_items_order_id_idx on public.order_items (order_id);

create or replace function public.set_products_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row
  execute function public.set_products_updated_at();

create or replace function public.is_restaurant_admin()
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
      and p.role = 'restaurant_admin'
  );
$$;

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

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    'customer',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

insert into public.profiles (id, role)
select u.id, 'customer'
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
);

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

create or replace function public.create_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_delivery_instructions text default null,
  p_idempotency_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_subtotal integer := 0;
  v_delivery_fee integer := 0;
  v_total integer;
  v_elem jsonb;
  v_product_id uuid;
  v_qty integer;
  v_product public.products%rowtype;
  v_line_total integer;
  v_name text;
  v_phone text;
  v_address text;
begin
  if v_user_id is null then
    raise exception 'Duhet të jesh i kyçur për të porositur.';
  end if;

  v_name := trim(coalesce(p_customer_name, ''));
  v_phone := trim(coalesce(p_customer_phone, ''));
  v_address := trim(coalesce(p_delivery_address, ''));

  if length(v_name) < 2 then
    raise exception 'Emri i klientit është i detyrueshëm.';
  end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) < 8 then
    raise exception 'Numri i telefonit nuk është i vlefshëm.';
  end if;
  if length(v_address) < 5 then
    raise exception 'Adresa e dorëzimit është e detyrueshme.';
  end if;

  if p_idempotency_key is not null and length(trim(p_idempotency_key)) > 0 then
    select id into v_order_id
    from public.orders
    where user_id = v_user_id
      and idempotency_key = trim(p_idempotency_key)
    limit 1;
    if found then
      return v_order_id;
    end if;
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Shporta është bosh.';
  end if;

  for v_elem in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_elem->>'product_id')::uuid;
    v_qty := (v_elem->>'quantity')::integer;

    if v_product_id is null or v_qty is null or v_qty < 1 then
      raise exception 'Artikull i pavlefshëm në shportë.';
    end if;

    select * into v_product
    from public.products
    where id = v_product_id
      and is_available = true
    for update;

    if not found then
      raise exception 'Produkti % nuk është i disponueshëm.', v_product_id;
    end if;

    v_line_total := round(v_product.price * 100)::integer * v_qty;
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  if v_subtotal < 500 then
    raise exception 'Porosia minimale është 5.00 €.';
  end if;

  v_total := v_subtotal + v_delivery_fee;

  insert into public.orders (
    user_id,
    customer_name,
    customer_phone,
    delivery_address,
    delivery_instructions,
    payment_method,
    status,
    subtotal_cents,
    delivery_fee_cents,
    total_cents,
    idempotency_key
  )
  values (
    v_user_id,
    v_name,
    v_phone,
    v_address,
    nullif(trim(coalesce(p_delivery_instructions, '')), ''),
    'cash',
    'pending',
    v_subtotal,
    v_delivery_fee,
    v_total,
    nullif(trim(coalesce(p_idempotency_key, '')), '')
  )
  returning id into v_order_id;

  for v_elem in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_elem->>'product_id')::uuid;
    v_qty := (v_elem->>'quantity')::integer;

    select * into v_product
    from public.products
    where id = v_product_id;

    v_line_total := round(v_product.price * 100)::integer * v_qty;

    insert into public.order_items (
      order_id,
      product_id,
      product_name,
      unit_price_cents,
      quantity,
      line_total_cents
    )
    values (
      v_order_id,
      v_product.id,
      v_product.name,
      round(v_product.price * 100)::integer,
      v_qty,
      v_line_total
    );
  end loop;

  return v_order_id;
end;
$$;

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

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.courier_locations enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'products', 'orders', 'order_items', 'courier_locations')
  loop
    execute format('drop policy if exists %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end;
$$;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_restaurant_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists products_public_select on public.products;
drop policy if exists products_select_available on public.products;
drop policy if exists products_select_admin on public.products;
drop policy if exists products_admin_insert on public.products;
drop policy if exists products_admin_update on public.products;
drop policy if exists products_admin_delete on public.products;
drop policy if exists products_insert_admin on public.products;
drop policy if exists products_update_admin on public.products;
drop policy if exists products_delete_admin on public.products;
create policy products_public_select
  on public.products for select
  to anon, authenticated
  using (is_available = true);
create policy products_select_admin
  on public.products for select
  to authenticated
  using (public.is_restaurant_admin());
create policy products_admin_insert
  on public.products for insert
  to authenticated
  with check (public.is_restaurant_admin());
create policy products_admin_update
  on public.products for update
  to authenticated
  using (public.is_restaurant_admin())
  with check (public.is_restaurant_admin());
create policy products_admin_delete
  on public.products for delete
  to authenticated
  using (public.is_restaurant_admin());

drop policy if exists orders_select_own on public.orders;
drop policy if exists orders_select_customer on public.orders;
drop policy if exists orders_select_admin on public.orders;
drop policy if exists orders_select_courier_claimed on public.orders;
create policy orders_select_customer
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());
create policy orders_select_admin
  on public.orders for select
  to authenticated
  using (public.is_restaurant_admin());
create policy orders_select_courier_claimed
  on public.orders for select
  to authenticated
  using (public.is_driver() and courier_id = auth.uid());

drop policy if exists orders_update_admin on public.orders;
create policy orders_update_admin
  on public.orders for update
  to authenticated
  using (public.is_restaurant_admin())
  with check (public.is_restaurant_admin());

drop policy if exists order_items_select on public.order_items;
create policy order_items_select
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = auth.uid() or public.is_restaurant_admin())
    )
  );

drop policy if exists order_items_select_courier on public.order_items;
create policy order_items_select_courier
  on public.order_items for select
  to authenticated
  using (
    public.is_driver()
    and exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.courier_id = auth.uid()
    )
  );

drop policy if exists courier_locations_select_customer on public.courier_locations;
drop policy if exists courier_locations_select_admin on public.courier_locations;
drop policy if exists courier_locations_select_courier on public.courier_locations;
drop policy if exists courier_locations_insert_courier on public.courier_locations;
drop policy if exists courier_locations_update_courier on public.courier_locations;

grant usage on schema public to anon, authenticated;
revoke all privileges on table public.profiles, public.products, public.orders,
  public.order_items, public.courier_locations from public, anon, authenticated;
revoke update (role) on table public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select on public.products to anon;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;

do $$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and p.prokind = 'f'
  loop
    execute format('ALTER FUNCTION %s SET search_path = public', fn.signature);
    execute format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', fn.signature);
    execute format('GRANT EXECUTE ON FUNCTION %s TO authenticated', fn.signature);
  end loop;
end;
$$;

do $$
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

  if exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'courier_locations'
  ) then
    alter publication supabase_realtime drop table public.courier_locations;
  end if;
end;
$$;

alter table public.orders replica identity full;

commit;
