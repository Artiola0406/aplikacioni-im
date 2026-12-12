-- A2a — Skema v2.
-- Ekzekutoje manualisht në Supabase SQL Editor pas migrimit A1.

begin;

-- Profili: lexim vetëm për vete ose nga administratori; shkrimi i role ndalohet.
alter table public.profiles
  add column if not exists default_address text;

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

revoke all on function public.is_restaurant_admin() from public, anon, authenticated;
grant execute on function public.is_restaurant_admin() to authenticated;

do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
  loop
    execute format('drop policy if exists %I on public.profiles', pol.policyname);
  end loop;
end;
$$;

create policy profiles_select_own_or_admin
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_restaurant_admin());

create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

revoke all privileges on table public.profiles from public, anon, authenticated;
revoke update (role, full_name, phone, default_address)
  on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, phone, default_address)
  on table public.profiles to authenticated;

-- Çmimi në cent është fusha e re; price ruhet për pajtueshmëri deri në A3.
alter table public.products
  add column if not exists price_cents integer;
alter table public.products
  add column if not exists is_offer boolean not null default false;
alter table public.products
  add column if not exists offer_price_cents integer;

update public.products
set price_cents = round(price * 100)::integer
where price_cents is null
  and price is not null;

update public.products
set is_offer = false
where is_offer is null;

alter table public.products
  alter column is_offer set default false,
  alter column is_offer set not null;

alter table public.products
  drop constraint if exists products_offer_price_check;
alter table public.products
  add constraint products_offer_price_check
  check (
    not is_offer
    or (
      offer_price_cents is not null
      and offer_price_cents > 0
      and price_cents is not null
      and offer_price_cents < price_cents
    )
  );

comment on column public.products.price is
  'Kolonë legacy për pajtueshmëri; hiqet në migrimin A3.';

-- Cilësimet publike të restorantit: id=1 kufizon tabelën në një rresht.
create table if not exists public.restaurant_settings (
  id integer primary key default 1,
  name text not null,
  phone text not null,
  address text not null,
  hours_text text not null,
  is_open boolean not null default true,
  constraint restaurant_settings_id_check check (id = 1)
);

alter table public.restaurant_settings
  drop constraint if exists restaurant_settings_id_check;
alter table public.restaurant_settings
  add constraint restaurant_settings_id_check check (id = 1);

insert into public.restaurant_settings (id, name, phone, address, hours_text, is_open)
values (1, 'Porosia', '+383 4X XXX XXX', '[Adresa], Skenderaj', '09:00 - 23:00', true)
on conflict (id) do nothing;

alter table public.restaurant_settings enable row level security;

do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'restaurant_settings'
  loop
    execute format('drop policy if exists %I on public.restaurant_settings', pol.policyname);
  end loop;
end;
$$;

create policy restaurant_settings_select_public
  on public.restaurant_settings for select
  to anon, authenticated
  using (true);

create policy restaurant_settings_update_admin
  on public.restaurant_settings for update
  to authenticated
  using (public.is_restaurant_admin())
  with check (public.is_restaurant_admin());

revoke all privileges on table public.restaurant_settings from public, anon, authenticated;
grant select on table public.restaurant_settings to anon, authenticated;
grant update on table public.restaurant_settings to authenticated;

-- Mënyra e përmbushjes dhe statuset e porosisë.
alter table public.orders
  add column if not exists fulfillment_type text default 'delivery';

update public.orders
set fulfillment_type = 'delivery'
where fulfillment_type is null;

alter table public.orders
  alter column fulfillment_type set default 'delivery',
  alter column fulfillment_type set not null;

alter table public.orders
  drop constraint if exists orders_fulfillment_type_check;
alter table public.orders
  add constraint orders_fulfillment_type_check
  check (fulfillment_type in ('delivery', 'pickup'));

alter table public.orders
  drop constraint if exists orders_status_check;

update public.orders
set status = 'preparing'
where status = 'confirmed';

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

-- Shënim opsional për artikullin e porosisë, deri në 200 karaktere.
alter table public.order_items
  add column if not exists note text;

alter table public.order_items
  drop constraint if exists order_items_note_length_check;
alter table public.order_items
  add constraint order_items_note_length_check
  check (char_length(note) <= 200);

-- Orders ruhet në Realtime; lokacionet e korrierit nuk përdoren në këtë fazë.
do $$
declare
  v_publication_all_tables boolean;
begin
  select puballtables
  into v_publication_all_tables
  from pg_publication
  where pubname = 'supabase_realtime';

  if not found then
    raise exception 'Publikimi supabase_realtime nuk ekziston.';
  end if;

  if v_publication_all_tables then
    raise exception 'supabase_realtime publikon të gjitha tabelat; courier_locations nuk mund të përjashtohet veçmas.';
  end if;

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

-- Indekse për filtrimin e menysë dhe listimin e porosive.
create index if not exists orders_user_id_created_at_idx
  on public.orders (user_id, created_at desc);
create index if not exists orders_status_idx
  on public.orders (status);
create index if not exists orders_fulfillment_type_status_idx
  on public.orders (fulfillment_type, status);
create index if not exists products_category_idx
  on public.products (category);
create index if not exists products_is_available_idx
  on public.products (is_available);

commit;
