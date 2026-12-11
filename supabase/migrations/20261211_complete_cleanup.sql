-- Pastrim i plotë i të dhënave demo/test nga aplikacioni.
-- Ruaj strukturën e tabelave, RLS, funksionet, migrimet dhe konfigurimin e Auth.
-- Ekzekuto vetëm në Supabase SQL Editor pasi të konfirmosh fshirjen.

begin;

delete from public.courier_locations;
delete from public.order_items;
delete from public.orders;
delete from public.products;
delete from public.profiles;

-- Konfirmim i përdoruesit: kjo fshin të gjitha llogaritë dhe të dhënat e Auth që lidhen me to.
delete from auth.users;

commit;
