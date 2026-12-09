-- Phase 4 — Hapi 5: krijimi i porosisë në transaksion (çmimet nga baza e të dhënave)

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
  v_delivery_fee integer := 100;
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

    v_line_total := round((v_product.price::numeric) * 100) * v_qty;
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  if v_subtotal <= 0 then
    raise exception 'Totali i porosisë është i pavlefshëm.';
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

    v_line_total := round((v_product.price::numeric) * 100) * v_qty;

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
      round((v_product.price::numeric) * 100),
      v_qty,
      v_line_total
    );
  end loop;

  return v_order_id;
end;
$$;

revoke all on function public.create_order(jsonb, text, text, text, text, text) from public;
grant execute on function public.create_order(jsonb, text, text, text, text, text) to authenticated;