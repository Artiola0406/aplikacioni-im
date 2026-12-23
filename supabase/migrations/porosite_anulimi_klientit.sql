-- Rregullon anulimin nga klienti: heq trigger-in që bllokonte edhe RPC-në cancel_my_order.
-- Brenda RPC-së auth.uid() mbetet klienti, prandaj trigger-i ndalonte çdo ndryshim statusi.
-- Mbrojtja nuk humbet: klienti nuk ka policy UPDATE mbi orders dhe migrimi 24 ia hoqi edhe lejen.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS porosite_pa_shkrim_direkt.sql (24).

-- Siguri: përsërit heqjen e shkrimit direkt, që trigger-i të mos hiqet pa të.
drop policy if exists orders_update_admin on public.orders;
revoke insert, update, delete on table public.orders from anon, authenticated;

drop trigger if exists orders_block_customer_sensitive_update_trg on public.orders;
drop function if exists public.orders_block_customer_sensitive_update();

-- ---------------------------------------------------------------------------
-- Verifikim — PRITET: trigger_bllokues = 0, leje_shkrimi = 0, policy_shkrimi = 0
-- ---------------------------------------------------------------------------
select
  (select count(*) from pg_trigger
    where tgrelid = 'public.orders'::regclass
      and tgname = 'orders_block_customer_sensitive_update_trg') as trigger_bllokues,
  (select count(*) from information_schema.role_table_grants
    where table_schema = 'public' and table_name = 'orders'
      and grantee in ('anon', 'authenticated')
      and privilege_type in ('INSERT', 'UPDATE', 'DELETE')) as leje_shkrimi,
  (select count(*) from pg_policies
    where schemaname = 'public' and tablename = 'orders'
      and cmd <> 'SELECT') as policy_shkrimi;
