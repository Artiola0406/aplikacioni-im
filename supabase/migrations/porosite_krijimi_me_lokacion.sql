-- create_order me delivery_lat / delivery_lng për dërgesë.
-- Idempotent. Ekzekuto në Supabase SQL Editor PAS supabase/migrations/lokacioni.sql.
-- MOS ekzekuto nga aplikacioni.

drop function if exists public.create_order(jsonb, text, text, text, text, text);
drop function if exists public.create_order(text, text, text, text, text, text, jsonb);

create or replace function public.create_order(
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_delivery_instructions text,
  p_fulfillment_type text,
  p_idempotency_key text,
  p_items jsonb,
  p_delivery_lat double precision default null,
  p_delivery_lng double precision default null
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
  v_delivery_lat double precision;
  v_delivery_lng double precision;
begin
  if v_user_id is null then
    raise exception 'Duhet të jesh i kyçur për të porositur.';
  end if;

  v_idempotency_key := nullif(btrim(coalesce(p_idempotency_key, '')), '');
  if v_idempotency_key is null then
    raise exception 'Çelësi idempotency është i detyrueshëm.';
  end if;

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

  v_delivery_lat := p_delivery_lat;
  v_delivery_lng := p_delivery_lng;

  if p_fulfillment_type = 'pickup' then
    if v_delivery_lat is not null or v_delivery_lng is not null then
      raise exception 'Koordinatat e dorëzimit nuk lejohen për marrje në lokal.';
    end if;
    v_address := null;
  else
    v_address := btrim(coalesce(p_delivery_address, ''));
    if char_length(v_address) < 5 then
      raise exception 'Adresa e dorëzimit është e detyrueshme.';
    end if;

    if v_delivery_lat is null or v_delivery_lng is null then
      raise exception 'Lokacioni i dorëzimit në hartë është i detyrueshëm.';
    end if;

    if not (
      v_delivery_lat >= 41.80
      and v_delivery_lat <= 43.32
      and v_delivery_lng >= 19.95
      and v_delivery_lng <= 21.85
    ) then
      raise exception 'Lokacioni i dorëzimit është jashtë Kosovës.';
    end if;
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
    delivery_lat,
    delivery_lng,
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
    v_delivery_lat,
    v_delivery_lng,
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

revoke all on function public.create_order(text, text, text, text, text, text, jsonb, double precision, double precision)
  from public, anon, authenticated;
grant execute on function public.create_order(text, text, text, text, text, text, jsonb, double precision, double precision)
  to authenticated;

-- ---------------------------------------------------------------------------
-- Verifikim (pas ekzekutimit)
-- ---------------------------------------------------------------------------

select pg_catalog.pg_get_function_identity_arguments(p.oid) as create_order_args
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'create_order';

select parameter_name, data_type, parameter_default
from information_schema.parameters
where specific_schema = 'public'
  and specific_name like (
    select p.proname || '_' || p.oid::text
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'create_order'
    limit 1
  )
order by ordinal_position;

select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'orders'
  and column_name in ('delivery_lat', 'delivery_lng', 'delivery_address')
order by column_name;

-- Test manual (si përdorues i kyçur, zëvendëso UUID produkti):
-- select public.create_order(
--   'Test Klient',
--   '044123456',
--   'Rruga e Testit 1, Prishtinë',
--   null,
--   'delivery',
--   gen_random_uuid()::text,
--   '[{"product_id":"<uuid>","quantity":1}]'::jsonb,
--   42.66,
--   21.16
-- );
-- Pritet dështim jashtë Kosovës me lat/lng 44.0, 20.0 dhe mesazh për pickup me koordinata jo null.