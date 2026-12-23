-- Mbyll shkrimin direkt mbi public.orders për anon/authenticated.
-- Statusi, courier_id, totalet etj. ndryshojnë vetëm përmes RPC (SECURITY DEFINER).
-- Mos ndrysho trigger-in orders_block_customer_sensitive_update.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS migrimeve 1–23.

drop policy if exists orders_update_admin on public.orders;

revoke update on table public.orders from authenticated;

revoke insert, update, delete on table public.orders from anon;

-- ---------------------------------------------------------------------------
-- Verifikim (pas ekzekutimit) — pritet: nuk ka policy UPDATE për orders;
-- authenticated/anon nuk kanë INSERT, UPDATE, DELETE në role_table_grants.
-- ---------------------------------------------------------------------------
-- select policyname, cmd from pg_policies
-- where schemaname = 'public' and tablename = 'orders';
--
-- select grantee, privilege_type
-- from information_schema.role_table_grants
-- where table_schema = 'public' and table_name = 'orders'
--   and grantee in ('authenticated', 'anon')
-- order by grantee, privilege_type;

-- ---------------------------------------------------------------------------
-- Rollback (vetëm nëse duhet të kthesh sjelljen e vjetër të UPDATE për admin)
-- ---------------------------------------------------------------------------
-- create policy orders_update_admin
--   on public.orders
--   for update
--   to authenticated
--   using (public.is_restaurant_admin())
--   with check (public.is_restaurant_admin());
-- grant update on table public.orders to authenticated;