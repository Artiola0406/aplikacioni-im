# Migrimet

**Faza 3** — ekzekuto në rend, në Supabase SQL Editor (pas [`dashboard-audit.sql`](../dashboard-audit.sql)):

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

J6 / `pronari_id`: nëse ekziston, kolona mund të mbetet; policy-t e reja zëvendësojnë ato të vjetra automatikisht.