-- Phase 4 — Hapi 4: politikat RLS për porositë

drop policy if exists orders_select_own on public.orders;
create policy orders_select_own
  on public.orders
  for select
  to authenticated
  using (user_id = auth.uid() or public.is_restaurant_admin());

drop policy if exists orders_update_admin on public.orders;
create policy orders_update_admin
  on public.orders
  for update
  to authenticated
  using (public.is_restaurant_admin())
  with check (public.is_restaurant_admin());

drop policy if exists order_items_select on public.order_items;
create policy order_items_select
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and (o.user_id = auth.uid() or public.is_restaurant_admin())
    )
  );

grant update on public.orders to authenticated;