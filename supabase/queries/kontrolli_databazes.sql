-- Audit leximi (Faza 2) — ekzekuto në Supabase SQL Editor.
-- Nuk ndryshon të dhëna. Ruaj rezultatet për Fazën 3.

-- PRITET: listë e tabelave publike
select tablename
from pg_tables
where schemaname = 'public'
order by tablename;

-- PRITET: kolonat e products (nëse tabela ekziston)
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'products'
order by ordinal_position;

-- PRITET: a është RLS aktiv për products
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in ('products', 'orders', 'profiles', 'restaurants')
order by c.relname;

-- PRITET: policy-t ekzistuese në public
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- PRITET: lejet e tabelës products (nëse ekziston)
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'products'
order by grantee, privilege_type;