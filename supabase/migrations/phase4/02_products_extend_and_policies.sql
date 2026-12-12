-- Phase 4 — Hapi 2: kolona shtesë për produktet dhe politikat e reja RLS.
-- The single-restaurant schema does not use a product-owner column.

alter table public.products
  add column if not exists ingredients text,
  add column if not exists image_url text;

-- Heq politikat e vjetra J6 të pronarit (nëse ekzistojnë)
drop policy if exists products_lexo_pronarin on public.products;
drop policy if exists products_shto_pronarin on public.products;
drop policy if exists products_ndrysho_pronarin on public.products;
drop policy if exists products_fshi_pronarin on public.products;

-- Lexim publik: vetëm produktet e disponueshme
drop policy if exists products_select_available on public.products;
create policy products_select_available
  on public.products
  for select
  to anon, authenticated
  using (is_available = true);

-- Administratori lexon të gjitha produktet
drop policy if exists products_select_admin on public.products;
create policy products_select_admin
  on public.products
  for select
  to authenticated
  using (public.is_restaurant_admin());

-- CRUD vetëm për administratorin
drop policy if exists products_insert_admin on public.products;
create policy products_insert_admin
  on public.products
  for insert
  to authenticated
  with check (public.is_restaurant_admin());

drop policy if exists products_update_admin on public.products;
create policy products_update_admin
  on public.products
  for update
  to authenticated
  using (public.is_restaurant_admin())
  with check (public.is_restaurant_admin());

drop policy if exists products_delete_admin on public.products;
create policy products_delete_admin
  on public.products
  for delete
  to authenticated
  using (public.is_restaurant_admin());

-- Qasje publikë në lexim
grant select on table public.products to anon;
grant select, insert, update, delete on table public.products to authenticated;