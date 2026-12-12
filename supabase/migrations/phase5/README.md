# Faza 5 — korrieri, statuse, Realtime

Ky skedar është referencë historike. Për gjendjen aktuale cloud, përdor migrimin e bashkuar A1 (`../20261212_a1_baza.sql`) pas auditimit; mos e ekzekuto këtë migrim veçmas. Vendimet aktuale përjashtojnë `courier_locations` dhe Realtime të lokacionit.

## Parakushte në databazë (obligative)

Ekzekuto **pas** migrimeve Phase 4 (`01`–`05` minimumi), kur ekzistojnë:

- Tabelat `public.orders` dhe `public.order_items`
- Funksioni `public.create_order(...)`
- RLS e Fazës 4 për porosi

**Në PROD aktuale (siç u auditua):** mungojnë `orders`, `order_items` dhe `create_order()`.
**Mos ekzekuto** `01_courier_tracking_and_statuses.sql` derisa Phase 4 të jetë aplikuar — ndryshimet mbi `orders` do të dështojnë nëse tabela nuk ekziston.

## Skedarët

| Skedar | Përmbajtje |
|--------|------------|
| `01_courier_tracking_and_statuses.sql` | `is_driver`, statuse (7), `courier_id`, `courier_locations`, RLS, RPC, trigger klienti, Realtime |

## Kontroll para ekzekutimit

- [ ] `profiles_role_check` tashmë lejon `customer`, `restaurant_admin`, `driver` — migrimi **nuk** e prek.
- [ ] `orders_status_check` nga Phase 4 `03_orders_schema.sql` zëvendësohet me 7 statuse.
- [ ] Korrieri para claim: vetëm `list_available_delivery_orders()` (`id`, `total_cents`, `created_at`).
- [ ] Pas claim: SELECT porosie/artikujsh përmes RLS + RPC `claim_order` / `set_delivery_status`.

## Pas ekzekutimit (Dashboard)

- Verifiko funksionet: `is_driver`, `list_available_delivery_orders`, `claim_order`, `set_delivery_status`
- Verifiko Realtime për `orders` dhe `courier_locations`
- Cakto një përdorues: `update profiles set role = 'driver' where id = '...'`