-- Porositë që ngecin te korrieri:
--   1) admin_release_order: admini e liron porosinë nga korrieri (kthehet te ready_for_delivery).
--      Pastaj e merr një korrier tjetër, ose admini e anulon si zakonisht.
--   2) Trigger mbi profiles: korrieri me dërgesë aktive nuk humb rolin dhe nuk fshihet.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS porosite_anulimi_klientit.sql (25).

-- ---------------------------------------------------------------------------
-- 1) Lirimi i porosisë
-- ---------------------------------------------------------------------------
create or replace function public.admin_release_order(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_kod text;
  v_shenja text;
begin
  if auth.uid() is null then
    raise exception 'Duhet të jesh i kyçur.';
  end if;
  if not public.is_restaurant_admin() then
    raise exception 'Vetëm administratori i restorantit mund ta lirojë porosinë.';
  end if;

  select o.*
    into v_order
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    raise exception 'Porosia nuk u gjet.';
  end if;

  if v_order.fulfillment_type <> 'delivery'
    or not (
      v_order.status = 'on_the_way'
      or (v_order.status = 'ready_for_delivery' and v_order.courier_id is not null)
    )
  then
    raise exception 'Kjo porosi nuk mund të lirohet nga korrieri.';
  end if;

  v_kod := public.njoftim_kodi_porosise(v_order.id);
  v_shenja := ':liruar:' || extract(epoch from clock_timestamp())::bigint::text;

  -- Çelësat e vjetër do t'i ndalonin njoftimet e dërgesës së re.
  update public.notifications n
  set dedupe_key = n.dedupe_key || v_shenja
  where n.order_id = v_order.id
    and (
      n.dedupe_key like v_order.id::text || ':ready_for_delivery%'
      or n.dedupe_key like v_order.id::text || ':on_the_way%'
      or n.dedupe_key like v_order.id::text || ':courier_claim%'
      or n.dedupe_key like v_order.id::text || ':reminder_ready_no_courier%'
    );

  delete from public.courier_locations cl
  where cl.order_id = v_order.id;

  update public.orders o
  set courier_id = null,
      status = 'ready_for_delivery',
      updated_at = now()
  where o.id = v_order.id;

  -- Kur statusi nuk ndryshon, trigger-i i statusit nuk i njofton korrierët.
  if v_order.status = 'ready_for_delivery' then
    perform public.njofto_rolin(
      'driver',
      'courier_new_order',
      'Dërgesë e re ' || v_kod,
      'Porosi e gatshme për marrje nga paneli i korrierit.',
      public.njoftim_pakodata(v_order.id, 'courier_new_order', 'ready_for_delivery'),
      v_order.id,
      'dergesa',
      v_order.id::text || ':ready_for_delivery',
      v_order.courier_id
    );
  end if;

  if v_order.courier_id is not null then
    perform public.krijo_njoftim(
      v_order.courier_id,
      'courier_new_order',
      'Porosia u lirua ' || v_kod,
      'Restoranti ta hoqi këtë dërgesë.',
      public.njoftim_pakodata(v_order.id, 'courier_new_order', 'ready_for_delivery'),
      v_order.id,
      'dergesa',
      null
    );
  end if;

  return v_order.id;
end;
$$;

revoke all on function public.admin_release_order(uuid) from public, anon, authenticated;
grant execute on function public.admin_release_order(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Korrieri me dërgesë aktive ruan rolin dhe llogarinë
-- ---------------------------------------------------------------------------
create or replace function public.profiles_mbro_korrierin_aktiv()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1
    from public.orders o
    where o.courier_id = old.id
      and o.status in ('ready_for_delivery', 'on_the_way')
  ) then
    raise exception 'DRIVER_HAS_ACTIVE_ORDERS';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.profiles_mbro_korrierin_aktiv() from public, anon, authenticated;

drop trigger if exists profiles_mbro_korrierin_rol_trg on public.profiles;
create trigger profiles_mbro_korrierin_rol_trg
  before update of role on public.profiles
  for each row
  when (old.role = 'driver' and new.role is distinct from old.role)
  execute function public.profiles_mbro_korrierin_aktiv();

drop trigger if exists profiles_mbro_korrierin_fshirje_trg on public.profiles;
create trigger profiles_mbro_korrierin_fshirje_trg
  before delete on public.profiles
  for each row
  when (old.role = 'driver')
  execute function public.profiles_mbro_korrierin_aktiv();

-- ---------------------------------------------------------------------------
-- Verifikim — PRITET: funksioni_lirimit = 1, trigger_korrieri = 2
-- porosi_te_ngecura: porosi në rrugë pa korrier; liroji nga aplikacioni (admin → porosia).
-- ---------------------------------------------------------------------------
select
  (select count(*) from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'admin_release_order') as funksioni_lirimit,
  (select count(*) from pg_trigger
    where tgrelid = 'public.profiles'::regclass
      and tgname like 'profiles_mbro_korrierin_%') as trigger_korrieri,
  (select count(*) from public.orders
    where status = 'on_the_way' and courier_id is null) as porosi_te_ngecura;
