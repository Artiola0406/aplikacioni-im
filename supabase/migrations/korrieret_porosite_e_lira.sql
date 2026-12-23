-- A10: Listë e porosive të lira vetëm për dërgesë (jo marrje në lokal).
-- Ekzekuto manualisht në Supabase SQL Editor.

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
    and coalesce(o.fulfillment_type, 'delivery') = 'delivery'
    and public.is_driver();
$$;

revoke all on function public.list_available_delivery_orders() from public;
grant execute on function public.list_available_delivery_orders() to authenticated;

-- Korrieri nuk mund të marrë porosi marrje në lokal.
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
    and coalesce(o.fulfillment_type, 'delivery') = 'delivery'
  returning o.id into v_id;

  if v_id is null then
    raise exception 'Porosia nuk është e disponueshme për marrje.';
  end if;

  return v_id;
end;
$$;

revoke all on function public.claim_order(uuid) from public;
grant execute on function public.claim_order(uuid) to authenticated;