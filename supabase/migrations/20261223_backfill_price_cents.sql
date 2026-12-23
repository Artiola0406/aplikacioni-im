-- Ploteso price_cents nga price kur mungon (create_order lexon vetëm price_cents).
-- Idempotent. Ekzekuto në Supabase SQL Editor.

update public.products
set price_cents = round(price * 100)::integer
where price_cents is null
  and price is not null
  and price > 0;

-- Oferta pa çmim oferte: çaktivizo flag-un që RPC mos të dështojë
update public.products
set is_offer = false
where is_offer = true
  and (offer_price_cents is null or offer_price_cents < 0);

-- Verifikim
select count(*) as pa_cmim
from public.products
where is_available = true
  and (price_cents is null or price_cents < 0);