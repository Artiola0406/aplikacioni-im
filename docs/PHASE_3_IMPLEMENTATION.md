# Faza 3 — Implementimi: një restorant, menu publike Supabase, RLS

**Data:** 9 dhjetor 2026  
**Qëllimi:** Një restorant i vetëm, menu nga Supabase në rrjedhën kryesore, shportë e unifikuar, RLS për lexim publik dhe shkrim admin.

---

## 1. Arkitektura e re

```mermaid
flowchart TD
  visitor[Vizitor pa login]
  home["/(tabs)/home"]
  productsSvc["lib/products.ts"]
  supabase[(Supabase products)]
  cart[CartContext]
  artikull["/artikull/id"]
  checkout["/checkout me login"]

  visitor --> home
  home --> productsSvc --> supabase
  home --> cart
  artikull --> productsSvc
  artikull --> cart
  cart --> checkout
```

- **Branding** (emër, hero, tarifë dërgese): [`src/config/restaurant.ts`](../src/config/restaurant.ts) — statik.
- **Menu**: `SELECT` nga `products` ku `is_available = true`, map në `MenuItem` (`priceCents`).
- **P1 i ruajtur:** shportë dhe tabs pa login; `checkout` dhe `shto-produkt` kërkojnë sesion; `shto-produkt` kërkon edhe `profiles.role = restaurant_admin` (UI + RLS).

---

## 2. Databazë dhe migrime

Skedarët (ekzekutim **manual** në Supabase SQL Editor, në rend):

| # | Skedar |
|---|--------|
| 1 | [`supabase/migrations/20241209100000_phase3_profiles.sql`](../supabase/migrations/20241209100000_phase3_profiles.sql) |
| 2 | [`supabase/migrations/20241209110000_phase3_products_columns.sql`](../supabase/migrations/20241209110000_phase3_products_columns.sql) |
| 3 | [`supabase/migrations/20241209120000_phase3_products_rls.sql`](../supabase/migrations/20241209120000_phase3_products_rls.sql) |

Para migrimeve: ekzekuto [`supabase/dashboard-audit.sql`](../supabase/dashboard-audit.sql) dhe ruaj rezultatet më poshtë (plotëso manualisht).

### Audit cloud (plotëso ti)

| Kontroll | Rezultati juaj |
|----------|----------------|
| Kolonat e `products` | _pa plotësuar_ |
| RLS aktiv në `products` | _pa plotësuar_ |
| Policy të vjetra (J6) | _pa plotësuar_ |
| Tabela `profiles` para/pas migrimit | _pa plotësuar_ |

### Politikat RLS (pas migrimit C)

| Policy | Rol | Veprim | Kusht |
|--------|-----|--------|-------|
| `products_public_select` | `anon`, `authenticated` | SELECT | `is_available = true` |
| `products_admin_insert` | `authenticated` | INSERT | `is_restaurant_admin()` |
| `products_admin_update` | `authenticated` | UPDATE | `is_restaurant_admin()` |
| `products_admin_delete` | `authenticated` | DELETE | `is_restaurant_admin()` |

Funksion ndihmës: `public.is_restaurant_admin()` lexon `profiles.role = 'restaurant_admin'`.

### Konfigurim manual në Supabase

1. Ekzekuto 3 migrimet sipas rendit.
2. Regjistro përdoruesin e administratorit në app, pastaj:

```sql
update public.profiles
set role = 'restaurant_admin'
where id = (select id from auth.users where email = 'email-i-yt@example.com');
```

3. Shto produkte test (Dashboard Table Editor ose SQL):

```sql
insert into public.products (name, description, price, category, is_available)
values
  ('Pizza Klasike', 'Salcë domate, mozzarella', 6.90, 'Pizza klasike', true),
  ('Pizza Oferta', 'E veçantë e javës', 5.50, 'Oferta', true);
```

4. Sigurohu që `.env.local` përdor vetëm çelësin **publishable** (anon).

**Nuk është implementuar në DB:** `orders`, `order_items`, `restaurants`.

---

## 3. Skedarë

### Krijuar

| Skedar |
|--------|
| `supabase/migrations/20241209100000_phase3_profiles.sql` |
| `supabase/migrations/20241209110000_phase3_products_columns.sql` |
| `supabase/migrations/20241209120000_phase3_products_rls.sql` |
| `src/config/restaurant.ts` |
| `src/types/product.ts` |
| `src/lib/money.ts` |
| `src/lib/products.ts` |
| `src/hooks/use-products.ts` |
| `src/hooks/use-restaurant-admin.ts` |
| `docs/PHASE_3_IMPLEMENTATION.md` |

### Ndryshuar

| Skedar | Ndryshim |
|--------|----------|
| `src/app/(tabs)/home.tsx` | Menu Supabase + UI restoranti të vetëm |
| `src/app/(tabs)/offers.tsx` | Oferta nga produktet (kategori «Oferta») |
| `src/app/artikull/[id].tsx` | Service + shportë |
| `src/app/(tabs)/cart.tsx`, `checkout.tsx` | `RESTAURANT_CONFIG`, `formatMoney` |
| `src/app/restaurant/[id].tsx`, `meny-supabase.tsx` | Redirect → home |
| `src/app/shto-produkt.tsx` | Gate admin |
| `src/data/restaurants.ts` | Hequr mock; vetëm re-export i `formatMoney` |
| Komponentët kartash | Import `formatMoney` nga `lib/money` |
| `supabase/migrations/README.md` | Udhëzime Faza 3 |
| `AGENTS.md` | Status projekti |

### Deprecated / jo në rrjedhë kryesore

- `RestaurantCard` — pa përdorim në tabs; mbetet për referencë.
- `src/data/produktet.ts` — i papërdorur ende.
- Rrugët `meny-supabase`, `restaurant/[id]` — redirect.

---

## 4. Teste

### Automatike (9 dhjetor 2026)

| Komanda | Rezultati |
|---------|-----------|
| `npx.cmd tsc --noEmit` | Kalon |
| `npx.cmd expo lint` | Kalon |
| `npx.cmd expo-doctor` | 20/20 |

### Manuale (pas migrimeve në cloud)

| Test | Pritja |
|------|--------|
| Hap app pa login | Home shfaq menu nga Supabase ose gabim RLS me «Provo përsëri» |
| Shto në shportë | Shporta përditësohet; checkout kërkon login |
| `/artikull/[id]` | Detaj + shtim në shportë |
| Tab Oferta | Vetëm kategori që përmbajnë «oferta» |
| Login si klient → `/shto-produkt` | Refuzohet (UI + RLS INSERT) |
| Login si `restaurant_admin` → shto produkt | INSERT sukses |
| Pa `.env` / RLS gabim | Asnjë fallback mock për produktet |

**Pa Supabase Dashboard:** testet e lejeve DB nuk mund të verifikohen plotësisht lokalisht.

---

## 5. Probleme të mbetura dhe hapat pasues

- Ekzekutimi i migrimeve dhe plotësimi i audit cloud (seksioni 2).
- Faza 4+: `orders`, checkout real, historik porosish.
- Panel admin, korrier, hartë — jashtë Fazës 3.
- Opsionale: heqje `explore.tsx`, unifikim `KartaProduktit` / `MenuItemCard` (P9).

---

*Fund i dokumentit — Faza 3 implementim kod.*