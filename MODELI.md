# Modeli i hyrjes dhe të dhënave

## Role

- `customer`
- `restaurant_admin`
- `driver`

Roli ruhet në `public.profiles` dhe lexohet nga aplikacioni për navigim dhe kontrolle UI.

## Autentifikimi

- Supabase Auth regjistron dhe kyç përdoruesit me email/fjalëkalim.
- Sesioni ruhet nga klienti Supabase në ruajtjen lokale të pajisjes.
- Aplikacioni nuk ruan fjalëkalime.
- Navigimi kontrollon role dhe sesion.

## Të dhënat

- `products`: menuja dhe informacioni i produkteve.
- `orders`: porosia dhe statusi i saj.
- `order_items`: artikujt që i përkasin porosisë.
- `courier_locations`: lokacioni i simuluar i korrierit.
- `profiles`: profili dhe roli i përdoruesit.

Qasja te të dhënat kontrollohet me RLS dhe funksionet/RPC të migrations.
