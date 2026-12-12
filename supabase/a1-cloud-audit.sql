-- Read-only supplement to dashboard-audit.sql for the A1 cloud audit.
-- Run only after dashboard-audit.sql. This file does not modify database state.

-- Columns of tables relevant to phases 3-5 and the current project decisions.
select table_name, ordinal_position, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
    'profiles', 'products', 'orders', 'order_items', 'courier_locations',
    'restaurant_settings', 'restaurants'
  )
order by table_name, ordinal_position;

-- RLS state for relevant tables.
select n.nspname as schema_name, c.relname as table_name,
       c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind in ('r', 'p')
  and c.relname in (
    'profiles', 'products', 'orders', 'order_items', 'courier_locations',
    'restaurant_settings', 'restaurants'
  )
order by c.relname;

-- Constraints, including their actual definitions.
select c.conrelid::regclass as table_name, c.conname as constraint_name,
       c.contype as constraint_type, pg_get_constraintdef(c.oid) as definition
from pg_constraint c
where c.connamespace = 'public'::regnamespace
  and c.conrelid::regclass::text in (
    'profiles', 'products', 'orders', 'order_items', 'courier_locations',
    'restaurant_settings', 'restaurants'
  )
order by table_name, constraint_name;

-- Function definitions, signatures, SECURITY DEFINER settings, and execution grants.
select p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       pg_get_function_result(p.oid) as result,
       p.prosecdef as security_definer, p.proconfig as function_settings,
       has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
       pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'handle_new_user', 'is_restaurant_admin', 'is_driver', 'set_user_role',
    'create_order', 'list_available_delivery_orders', 'claim_order',
    'set_delivery_status', 'admin_set_order_status', 'cancel_my_order'
  )
order by p.proname, arguments;

-- Non-internal triggers on auth.users and their function definitions.
select t.tgname as trigger_name, pg_get_triggerdef(t.oid) as trigger_definition,
       pn.nspname as function_schema, p.proname as function_name,
       p.prosecdef as security_definer, p.proconfig as function_settings,
       pg_get_functiondef(p.oid) as function_definition
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
join pg_proc p on p.oid = t.tgfoid
join pg_namespace pn on pn.oid = p.pronamespace
where n.nspname = 'auth' and c.relname = 'users' and not t.tgisinternal
order by t.tgname;

-- Realtime publication and its public tables.
select pubname, puballtables, pubinsert, pubupdate, pubdelete
from pg_publication
where pubname = 'supabase_realtime';

select pubname, schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime' and schemaname = 'public'
order by tablename;

-- SQL grants for relevant tables.
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in (
    'profiles', 'products', 'orders', 'order_items', 'courier_locations',
    'restaurant_settings', 'restaurants'
  )
order by table_name, grantee, privilege_type;
