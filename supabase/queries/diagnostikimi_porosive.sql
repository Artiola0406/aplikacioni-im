-- Diagnostikim leximi për porositë — ekzekuto në Supabase SQL Editor.
-- Nuk ndryshon të dhëna.

-- A) RPC create_order
select p.oid, pg_get_function_identity_arguments(p.oid) as args
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'create_order';

-- B) Kolonat kritike të orders
select column_name, is_nullable, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'orders'
  and column_name in (
    'delivery_address', 'delivery_lat', 'delivery_lng',
    'fulfillment_type', 'idempotency_key', 'status', 'subtotal_cents'
  )
order by column_name;

-- C) Restoranti
select id, is_open, name from public.restaurant_settings where id = 1;

-- D) Produkte që mund të thyjnë create_order
select id, name, is_available, price, price_cents, is_offer, offer_price_cents
from public.products
where is_available = true
  and (
    price_cents is null
    or (is_offer = true and offer_price_cents is null)
  )
limit 20;

-- E) Leje ekzekutimi RPC
select grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public' and routine_name = 'create_order';