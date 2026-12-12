# Migrimet

## A1 — pastrimi i bazës

Pas auditimit cloud, ekzekuto vetëm [`20261212_a1_baza.sql`](20261212_a1_baza.sql) në Supabase SQL Editor. Migrimi është idempotent, nuk përmban seed dhe nuk krijon gjurmim lokacioni. Nëse ndalet për porosi me statusin `confirmed` ose çmime të pavlefshme, zgjidhi ato të dhëna dhe ekzekutoje përsëri.

Seed-i historik është arkivuar te [`_arkiv/phase4/06_seed_urban_bite.sql`](_arkiv/phase4/06_seed_urban_bite.sql); mos e ekzekuto.

**Historik — mos i ekzekuto veçmas në cloud pas A1.** Skedarët e Fazës 3 dokumentojnë migrimet origjinale:

| Skedar | Përmbajtje |
|--------|------------|
| `20241209100000_phase3_profiles.sql` | `profiles`, trigger regjistrimi, RLS vetë-hapje |
| `20241209110000_phase3_products_columns.sql` | Tabela/kolona `products`, `image_url` |
| `20241209120000_phase3_products_rls.sql` | Lexim publik + shkrim admin |

**Pas migrimeve:**

1. Regjistro një përdorues në app, pastaj në SQL Editor:
   ```sql
   update public.profiles
   set role = 'restaurant_admin'
   where id = (select id from auth.users where email = 'email-i-yt@example.com');
   ```
2. Testo pa login: `select id, name from products where is_available = true;` (si anon në app).
3. Dokumento datën e ekzekutimit në [`docs/PHASE_3_IMPLEMENTATION.md`](../../docs/PHASE_3_IMPLEMENTATION.md).

**Jo në Faza 3:** `orders`, `order_items`, `restaurants` në DB (branding mbetet në `src/config/restaurant.ts`).
