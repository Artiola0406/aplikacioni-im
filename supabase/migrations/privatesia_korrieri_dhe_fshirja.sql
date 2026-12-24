-- Privatësia e klientit dhe fshirja e llogarisë:
--   1) korrieri e lexon porosinë dhe artikujt vetëm gjatë dërgesës dhe deri 24 orë pas saj;
--   2) delete_my_account refuzohet me porosi në përgatitje, gati ose në rrugë;
--   3) administratori i fundit nuk mund ta fshijë llogarinë.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS porosite_kufijte.sql (28).

-- ---------------------------------------------------------------------------
-- 1) Qasja e korrierit
-- ---------------------------------------------------------------------------
-- Pas dorëzimit ose anulimit, updated_at është koha kur përfundoi porosia.
drop policy if exists orders_select_courier_claimed on public.orders;
create policy orders_select_courier_claimed
  on public.orders
  for select
  to authenticated
  using (
    public.is_driver()
    and courier_id = auth.uid()
    and (
      status in ('ready_for_delivery', 'on_the_way')
      or (status in ('delivered', 'cancelled') and updated_at > now() - interval '24 hours')
    )
  );

-- Nënpyetja mbi orders kalon nëpër RLS, prandaj vlen i njëjti afat.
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
        and o.courier_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- 2) dhe 3) Fshirja e llogarisë
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
begin
  if v_uid is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;

  select p.role
    into v_role
  from public.profiles p
  where p.id = v_uid;

  if v_role = 'restaurant_admin' then
    -- Dy adminë që fshihen njëkohësisht kontrollohen njëri pas tjetrit.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('admin_i_fundit', 0));
    if not exists (
      select 1
      from public.profiles p
      where p.role = 'restaurant_admin'
        and p.id <> v_uid
    ) then
      raise exception 'Je administratori i fundit i restorantit, prandaj llogaria nuk mund të fshihet.';
    end if;
  end if;

  -- Bllokon porositë e veta, që statusi të mos ndryshojë gjatë fshirjes.
  perform 1 from public.orders o where o.user_id = v_uid for update;

  if exists (
    select 1
    from public.orders o
    where o.user_id = v_uid
      and o.status in ('preparing', 'ready_for_delivery', 'on_the_way')
  ) then
    raise exception 'Ke një porosi që nuk ka përfunduar. Llogarinë mund ta fshish pasi të përfundojë.';
  end if;

  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- Verifikim — PRITET: politikat = 2, funksioni = 1
-- ---------------------------------------------------------------------------
select
  (select count(*) from pg_policies
    where schemaname = 'public'
      and policyname in ('orders_select_courier_claimed', 'order_items_select_courier')) as politikat,
  (select count(*) from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'delete_my_account') as funksioni;
