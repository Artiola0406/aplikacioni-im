-- Rregullimet finale — idempotent. Ekzekuto seksionet në rend në SQL Editor (prod/staging).
-- MOS ekzekuto nga aplikacioni. Pas çdo seksioni: verifiko që nuk ka ERROR.

-- ---------------------------------------------------------------------------
-- 1) Skema v2 (pjesë nga A2a): fulfillment, statuse, shënime, restaurant_settings
-- ---------------------------------------------------------------------------
alter table public.orders
  add column if not exists fulfillment_type text default 'delivery';

update public.orders set fulfillment_type = 'delivery' where fulfillment_type is null;

alter table public.orders
  alter column fulfillment_type set default 'delivery',
  alter column fulfillment_type set not null;

alter table public.orders drop constraint if exists orders_fulfillment_type_check;
alter table public.orders
  add constraint orders_fulfillment_type_check
  check (fulfillment_type in ('delivery', 'pickup'));

alter table public.orders drop constraint if exists orders_status_check;
update public.orders set status = 'preparing' where status = 'confirmed';
alter table public.orders
  add constraint orders_status_check
  check (
    status in (
      'pending', 'preparing', 'ready_for_delivery', 'on_the_way', 'delivered', 'cancelled'
    )
  );

alter table public.order_items add column if not exists note text;
alter table public.order_items drop constraint if exists order_items_note_length_check;
alter table public.order_items
  add constraint order_items_note_length_check check (char_length(note) <= 200);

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
values (1, 'Porosia', '+383 4X XXX XXX', '[Adresa], Skenderaj', '09:00 - 23:00', true)
on conflict (id) do nothing;

alter table public.products add column if not exists price_cents integer;
alter table public.products add column if not exists is_offer boolean not null default false;
alter table public.products add column if not exists offer_price_cents integer;
update public.products
set price_cents = round(price * 100)::integer
where price_cents is null and price is not null;

-- ---------------------------------------------------------------------------
-- 2) Telefon Kosovë (profiles) — NOT VALID që të mos prishen rreshtat e vjetër
-- ---------------------------------------------------------------------------
-- Në databazë të re kolona mungon ende këtu (shtohet edhe te profilet_telefoni.sql).
alter table public.profiles add column if not exists phone text;

alter table public.profiles drop constraint if exists profiles_phone_kosovo_check;
alter table public.profiles
  add constraint profiles_phone_kosovo_check
  check (phone is null or phone ~ '^(043|044|045|048|049)[0-9]{6}$')
  not valid;

-- ---------------------------------------------------------------------------
-- 3) RPC dhe lejet (bazuar në A2b, përditësuar për telefon Kosovë)
-- ---------------------------------------------------------------------------

-- Pickup nuk ka adresë dërgese.
alter table public.orders
  alter column delivery_address drop not null;

-- Funksionet ndihmëse përdoren vetëm nga përdoruesit e kyçur dhe politikat e tyre.
revoke all on function public.is_restaurant_admin() from public, anon, authenticated;
grant execute on function public.is_restaurant_admin() to authenticated;
revoke all on function public.is_driver() from public, anon, authenticated;
grant execute on function public.is_driver() to authenticated;

-- Mos lër RPC-në e vjetër të krijimit të porosisë si overload të përdorshëm.
drop function if exists public.create_order(jsonb, text, text, text, text, text);
drop function if exists public.create_order(text, text, text, text, text, text, jsonb);

create function public.create_order(
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_delivery_instructions text,
  p_fulfillment_type text,
  p_idempotency_key text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_restaurant_open boolean;
  v_name text;
  v_phone text;
  v_address text;
  v_idempotency_key text;
  v_subtotal bigint := 0;
  v_total bigint;
  v_elem jsonb;
  v_product_id uuid;
  v_product_id_text text;
  v_quantity_text text;
  v_quantity integer;
  v_product public.products%rowtype;
  v_unit_price integer;
  v_line_total bigint;
  v_note text;
begin
  if v_user_id is null then
    raise exception 'Duhet të jesh i kyçur për të porositur.';
  end if;

  v_idempotency_key := nullif(btrim(coalesce(p_idempotency_key, '')), '');
  if v_idempotency_key is null then
    raise exception 'Çelësi idempotency është i detyrueshëm.';
  end if;

  -- Serializon kërkesat me të njëjtin përdorues dhe çelës.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text || ':' || v_idempotency_key, 0)
  );

  select o.id
    into v_order_id
  from public.orders o
  where o.user_id = v_user_id
    and o.idempotency_key = v_idempotency_key
  limit 1;

  if found then
    return v_order_id;
  end if;

  select rs.is_open
    into v_restaurant_open
  from public.restaurant_settings rs
  where rs.id = 1;

  if not found or v_restaurant_open is distinct from true then
    raise exception 'Restoranti është mbyllur';
  end if;

  v_name := btrim(coalesce(p_customer_name, ''));
  v_phone := regexp_replace(btrim(coalesce(p_customer_phone, '')), '\D', '', 'g');

  if char_length(v_name) < 2 then
    raise exception 'Emri i klientit është i detyrueshëm.';
  end if;

  if v_phone !~ '^(043|044|045|048|049)[0-9]{6}$' then
    raise exception 'Numri i telefonit duhet të ketë 9 shifra dhe të fillojë me 043, 044, 045, 048 ose 049.';
  end if;

  if p_fulfillment_type is null
    or p_fulfillment_type not in ('delivery', 'pickup')
  then
    raise exception 'Lloji i porosisë duhet të jetë delivery ose pickup.';
  end if;

  if p_fulfillment_type = 'delivery' then
    v_address := btrim(coalesce(p_delivery_address, ''));
    if char_length(v_address) < 5 then
      raise exception 'Adresa e dorëzimit është e detyrueshme.';
    end if;
  else
    v_address := null;
  end if;

  if p_items is null
    or jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) = 0
  then
    raise exception 'Shporta është bosh.';
  end if;

  for v_elem in
    select item.value from jsonb_array_elements(p_items) as item(value)
  loop
    if jsonb_typeof(v_elem) is distinct from 'object' then
      raise exception 'Artikull i pavlefshëm në shportë.';
    end if;

    v_product_id_text := v_elem->>'product_id';
    if v_product_id_text is null
      or v_product_id_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then
      raise exception 'Artikull i pavlefshëm në shportë.';
    end if;
    v_product_id := v_product_id_text::uuid;

    v_quantity_text := v_elem->>'quantity';
    if v_quantity_text is null or v_quantity_text !~ '^[0-9]{1,2}$' then
      raise exception 'Sasia duhet të jetë nga 1 deri në 20.';
    end if;
    v_quantity := v_quantity_text::integer;
    if v_quantity < 1 or v_quantity > 20 then
      raise exception 'Sasia duhet të jetë nga 1 deri në 20.';
    end if;

    if v_elem ? 'note'
      and jsonb_typeof(v_elem->'note') not in ('string', 'null')
    then
      raise exception 'Shënimi i artikullit është i pavlefshëm.';
    end if;
    v_note := nullif(btrim(v_elem->>'note'), '');
    if char_length(coalesce(v_note, '')) > 200 then
      raise exception 'Shënimi i artikullit nuk mund të jetë më i gjatë se 200 karaktere.';
    end if;

    select p.*
      into v_product
    from public.products p
    where p.id = v_product_id
      and p.is_available = true
    for update;

    if not found then
      raise exception 'Produkti % nuk është i disponueshëm.', v_product_id;
    end if;

    v_unit_price := case
      when v_product.is_offer then v_product.offer_price_cents
      else v_product.price_cents
    end;

    if v_unit_price is null or v_unit_price < 0 then
      raise exception 'Çmimi i produktit % nuk është i vlefshëm.', v_product_id;
    end if;

    v_subtotal := v_subtotal + (v_unit_price::bigint * v_quantity);
  end loop;

  if v_subtotal < 500 then
    raise exception 'Porosia minimale është 5.00 €';
  end if;
  if v_subtotal > 2147483647 then
    raise exception 'Totali i porosisë është tepër i madh.';
  end if;
  v_total := v_subtotal;

  insert into public.orders (
    user_id,
    customer_name,
    customer_phone,
    delivery_address,
    delivery_instructions,
    fulfillment_type,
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
    nullif(btrim(coalesce(p_delivery_instructions, '')), ''),
    p_fulfillment_type,
    'cash',
    'pending',
    v_subtotal::integer,
    0,
    v_total::integer,
    v_idempotency_key
  )
  returning id into v_order_id;

  for v_elem in
    select item.value from jsonb_array_elements(p_items) as item(value)
  loop
    v_product_id := (v_elem->>'product_id')::uuid;
    v_quantity := (v_elem->>'quantity')::integer;
    v_note := nullif(btrim(v_elem->>'note'), '');

    select p.*
      into v_product
    from public.products p
    where p.id = v_product_id;

    v_unit_price := case
      when v_product.is_offer then v_product.offer_price_cents
      else v_product.price_cents
    end;
    v_line_total := v_unit_price::bigint * v_quantity;

    insert into public.order_items (
      order_id,
      product_id,
      product_name,
      unit_price_cents,
      quantity,
      line_total_cents,
      note
    )
    values (
      v_order_id,
      v_product.id,
      v_product.name,
      v_unit_price,
      v_quantity,
      v_line_total::integer,
      v_note
    );
  end loop;

  return v_order_id;
end;
$$;

revoke all on function public.create_order(text, text, text, text, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_order(text, text, text, text, text, text, jsonb)
  to authenticated;

create or replace function public.cancel_my_order(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_status text;
  v_order_id uuid;
begin
  if v_user_id is null then
    raise exception 'Duhet të jesh i kyçur për të anuluar porosinë.';
  end if;

  select o.status
    into v_status
  from public.orders o
  where o.id = p_order_id
    and o.user_id = v_user_id
  for update;

  if not found then
    raise exception 'Porosia nuk u gjet ose nuk të takon ty.';
  end if;
  if v_status <> 'pending' then
    raise exception 'Porosia mund të anulohet vetëm kur statusi është pending.';
  end if;

  update public.orders o
  set status = 'cancelled',
      updated_at = now()
  where o.id = p_order_id
  returning o.id into v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.cancel_my_order(uuid) from public, anon, authenticated;
grant execute on function public.cancel_my_order(uuid) to authenticated;

create or replace function public.admin_set_order_status(
  p_order_id uuid,
  p_new_status text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_order_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_restaurant_admin() then
    raise exception 'Vetëm administratori i restorantit mund të ndryshojë statusin.';
  end if;

  select o.*
    into v_order
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    raise exception 'Porosia nuk u gjet.';
  end if;

  if (v_order.status = 'pending' and p_new_status = 'preparing')
    or (v_order.status = 'preparing' and p_new_status = 'ready_for_delivery')
    or (
      v_order.status = 'ready_for_delivery'
      and p_new_status = 'delivered'
      and v_order.fulfillment_type = 'pickup'
    )
    or (
      v_order.status in ('pending', 'preparing', 'ready_for_delivery')
      and p_new_status = 'cancelled'
    )
  then
    update public.orders o
    set status = p_new_status,
        updated_at = now()
    where o.id = p_order_id
    returning o.id into v_order_id;

    return v_order_id;
  end if;

  raise exception 'Kalimi i statusit nga % në % nuk lejohet.', v_order.status, p_new_status;
end;
$$;

revoke all on function public.admin_set_order_status(uuid, text)
  from public, anon, authenticated;
grant execute on function public.admin_set_order_status(uuid, text) to authenticated;

create or replace function public.list_available_delivery_orders()
returns table (
  id uuid,
  total_cents integer,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_driver() then
    raise exception 'Vetëm korrieri mund të shohë porositë e disponueshme.';
  end if;

  return query
  select o.id, o.total_cents, o.created_at
  from public.orders o
  where o.fulfillment_type = 'delivery'
    and o.status = 'ready_for_delivery'
    and o.courier_id is null;
end;
$$;

revoke all on function public.list_available_delivery_orders()
  from public, anon, authenticated;
grant execute on function public.list_available_delivery_orders() to authenticated;

create or replace function public.claim_order(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
begin
  if v_user_id is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_driver() then
    raise exception 'Vetëm korrieri mund të marrë porosi.';
  end if;

  update public.orders o
  set courier_id = v_user_id,
      updated_at = now()
  where o.id = p_order_id
    and o.fulfillment_type = 'delivery'
    and o.status = 'ready_for_delivery'
    and o.courier_id is null
  returning o.id into v_order_id;

  if v_order_id is null then
    raise exception 'Porosia nuk është e disponueshme për marrje.';
  end if;

  return v_order_id;
end;
$$;

revoke all on function public.claim_order(uuid) from public, anon, authenticated;
grant execute on function public.claim_order(uuid) to authenticated;

create or replace function public.set_delivery_status(
  p_order_id uuid,
  p_new_status text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_current_status text;
  v_order_id uuid;
begin
  if v_user_id is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_driver() then
    raise exception 'Vetëm korrieri mund të ndryshojë këtë status.';
  end if;
  if p_new_status is null
    or p_new_status not in ('on_the_way', 'delivered')
  then
    raise exception 'Statusi i lejuar: on_the_way ose delivered.';
  end if;

  select o.status
    into v_current_status
  from public.orders o
  where o.id = p_order_id
    and o.fulfillment_type = 'delivery'
    and o.courier_id = v_user_id
  for update;

  if not found then
    raise exception 'Porosia nuk u gjet ose nuk të takon ty.';
  end if;
  if p_new_status = 'on_the_way' and v_current_status <> 'ready_for_delivery' then
    raise exception 'Porosia duhet të jetë ready_for_delivery për të nisur dërgesën.';
  end if;
  if p_new_status = 'delivered' and v_current_status <> 'on_the_way' then
    raise exception 'Porosia duhet të jetë on_the_way për të shënuar dorëzimin.';
  end if;

  update public.orders o
  set status = p_new_status,
      updated_at = now()
  where o.id = p_order_id
    and o.courier_id = v_user_id
  returning o.id into v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.set_delivery_status(uuid, text)
  from public, anon, authenticated;
grant execute on function public.set_delivery_status(uuid, text) to authenticated;

create or replace function public.set_user_role(target_email text, new_role text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target_user_id uuid;
  v_current_role text;
begin
  if auth.uid() is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_restaurant_admin() then
    raise exception 'Vetëm administratori i restorantit mund të ndryshojë rolet.';
  end if;
  if new_role is null or new_role not in ('customer', 'driver') then
    raise exception 'Roli i ri duhet të jetë customer ose driver.';
  end if;
  if nullif(btrim(coalesce(target_email, '')), '') is null then
    raise exception 'Email-i është i detyrueshëm.';
  end if;

  select u.id
    into v_target_user_id
  from auth.users u
  where lower(u.email) = lower(btrim(target_email))
  limit 1;

  if v_target_user_id is null then
    raise exception 'Përdoruesi nuk ekziston. Duhet të regjistrohet së pari.';
  end if;

  select p.role
    into v_current_role
  from public.profiles p
  where p.id = v_target_user_id
  for update;

  if not found then
    raise exception 'Profili i përdoruesit nuk u gjet.';
  end if;
  if v_current_role = 'restaurant_admin' then
    raise exception 'Roli i administratorit të restorantit nuk mund të ndryshohet.';
  end if;

  update public.profiles p
  set role = new_role
  where p.id = v_target_user_id;

  return v_target_user_id;
end;
$$;

revoke all on function public.set_user_role(text, text) from public, anon, authenticated;
grant execute on function public.set_user_role(text, text) to authenticated;

create or replace function public.list_couriers()
returns table (
  full_name text,
  phone text,
  email text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_restaurant_admin() then
    raise exception 'Vetëm administratori i restorantit mund të shohë korrierët.';
  end if;

  return query
  select p.full_name::text, p.phone::text, u.email::text
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'driver'
  order by p.full_name nulls last, u.email;
end;
$$;

revoke all on function public.list_couriers() from public, anon, authenticated;
grant execute on function public.list_couriers() to authenticated;

drop function if exists public.set_restaurant_open(boolean);

create or replace function public.set_restaurant_open(p_is_open boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_open boolean := p_is_open;
begin
  if auth.uid() is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_restaurant_admin() then
    raise exception 'Vetëm administratori i restorantit mund të ndryshojë orarin.';
  end if;
  if v_open is null then
    raise exception 'Vlera e hapjes nuk mund të jetë NULL.';
  end if;

  update public.restaurant_settings rs
  set is_open = v_open
  where rs.id = 1;

  if not found then
    raise exception 'Cilësimet e restorantit nuk u gjetën.';
  end if;

  return v_open;
end;
$$;

revoke all on function public.set_restaurant_open(boolean) from public, anon, authenticated;
grant execute on function public.set_restaurant_open(boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 4) Realtime për orders
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
exception
  when undefined_object then
    raise notice 'Publikimi supabase_realtime mungon — aktivizoje nga paneli Supabase.';
end;
$$;

alter table public.orders replica identity full;
