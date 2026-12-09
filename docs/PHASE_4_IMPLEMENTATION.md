# Faza 4 — Implementimi

## Përmbledhje

Faza 4 lidh menynë publike URBAN BITE me Supabase, shportën dhe checkout-in real përmes RPC `create_order`, panelin e administratorit për produkte/porosi, dhe historinë e porosive për klientët.

## Ndryshimet kryesore

- **Navigim publik:** `(tabs)` nuk kërkon më hyrje; vizitorët shfletojnë menynë dhe shportën.
- **Checkout:** kërkon autentifikim; porosia krijohet në Supabase (jo demo).
- **Menyja:** `/(tabs)/menu` lexon produktet e disponueshme nga `products`.
- **Admin:** `/(admin)` me rolin `restaurant_admin` — produkte CRUD, porosi, statusi.
- **Konfigurim:** `src/data/restaurant-config.ts` — emri URBAN BITE, dërgesa 1.00 €.

## Skedarë të krijuar

| Skedar |
|--------|
| `src/data/restaurant-config.ts` |
| `src/constants/product-images.ts` |
| `src/lib/products.ts` |
| `src/lib/orders.ts` |
| `src/hooks/use-profile.ts` |
| `src/components/ProductForm.tsx` |
| `src/app/(tabs)/menu.tsx` |
| `src/app/(tabs)/orders.tsx` |
| `src/app/order/[id].tsx` |
| `src/app/(admin)/_layout.tsx` |
| `src/app/(admin)/(panel)/_layout.tsx` |
| `src/app/(admin)/(panel)/index.tsx` |
| `src/app/(admin)/(panel)/products.tsx` |
| `src/app/(admin)/(panel)/shto-produkt.tsx` |
| `src/app/(admin)/(panel)/orders.tsx` |
| `src/app/(admin)/(panel)/profile.tsx` |
| `src/app/(admin)/ndrysho-produkt/[id].tsx` |
| `src/app/(admin)/order/[id].tsx` |
| `supabase/migrations/phase4/01_helpers_and_profiles.sql` |
| `supabase/migrations/phase4/02_products_extend_and_policies.sql` |
| `supabase/migrations/phase4/03_orders_schema.sql` |
| `supabase/migrations/phase4/04_orders_policies.sql` |
| `supabase/migrations/phase4/05_create_order_function.sql` |
| `supabase/migrations/phase4/06_seed_urban_bite.sql` |

## Skedarë të modifikuar

- `src/app/_layout.tsx`, `index.tsx`, `checkout.tsx`, `artikull/[id].tsx`, `login.tsx`, `shto-produkt.tsx`, `meny-supabase.tsx`, `restaurant/[id].tsx`
- `src/app/(tabs)/_layout.tsx`, `home.tsx`, `cart.tsx`, `profile.tsx`
- `src/components/MenuItemCard.tsx`
- `src/data/restaurants.ts`, `src/types.ts`

## Radha e migrimeve SQL (ekzekuto manualisht në Supabase SQL Editor)

1. `supabase/migrations/phase4/01_helpers_and_profiles.sql`
2. `supabase/migrations/phase4/02_products_extend_and_policies.sql`
3. `supabase/migrations/phase4/03_orders_schema.sql`
4. `supabase/migrations/phase4/04_orders_policies.sql`
5. `supabase/migrations/phase4/05_create_order_function.sql`
6. `supabase/migrations/phase4/06_seed_urban_bite.sql` — **para ekzekutimit** ndrysho emailin e administratorit në skedar.

> Mos i riekzekuto migrimet e Fazës 3. Faza 4 supozon që `profiles` dhe `products` (me `pronari_id`) ekzistojnë tashmë.

## Seed i menusë URBAN BITE

1. Krijo ose përdor një llogari Supabase Auth për administratorin.
2. Në `profiles`, vendos `role = 'restaurant_admin'` për atë `id`:

```sql
update public.profiles
set role = 'restaurant_admin'
where id = (select id from auth.users where email = 'EMAILI_YT@example.com');
```

3. Në `06_seed_urban_bite.sql`, zëvendëso `VENDOS_EMAILIN_E_ADMINIT_KETU` me të njëjtin email.
4. Ekzekuto skedarin. Produktet shtohen vetëm nëse emri nuk ekziston (idempotent).

## Si të testosh

1. **Publik:** hap app pa hyrje → Menyja → kërko/filtro → detaj produkti → shto në shportë.
2. **Checkout:** hyr → Shporta → Pagesa → plotëso fushat → konfirmo (kërkon migrimet 03–05).
3. **Klient:** Porositë e mia → detaj porosie.
4. **Admin:** hyr si `restaurant_admin` → Paneli → shto/ndrysho/fshi produkt → shiko porosi → ndrysho statusin.
5. **Siguri:** me llogari klienti, provo insert/update në `products` nga SQL/API — duhet të dështojë (RLS).

Komandat lokale:

```bash
npx.cmd tsc --noEmit
npx.cmd expo lint
npx.cmd expo-doctor
```

**Rezultate të ekzekutuara në implementim:**
- `npx tsc --noEmit` — **kaloi** (pas rigjenerimit të typed routes nga Expo).
- `npx expo lint` — **dështoi**: mungon ESLint ≥ 8.57 në projekt (problem i vjetër).
- `npx expo-doctor` — **19/20**: mospërputhje të vogla versionesh paketash Expo SDK 58 (jo blocker i Fazës 4).

## Kufizime të mbetura

- Një restorant (URBAN BITE); lista e vjetër me shumë restorante është hequr nga Home.
- Vetëm pagesa **cash on delivery**.
- Nuk ka GPS, njoftime push, pagesa online, panel web.
- Nëse migrimet Faza 4 nuk janë ekzekutuar, menyja publike dhe checkout do të raportojnë gabime Supabase.
- Politikat e reja të produkteve zëvendësojnë politikat J6 `products_*_pronarin`; kjo është e nevojshme për meny publike.