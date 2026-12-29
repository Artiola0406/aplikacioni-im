# Supabase në këtë projekt

Ky folder mban **skedarë SQL reference**, **seed** dhe **Edge Functions**. Migrimet **nuk** ekzekutohen automatikisht nga repo-ja — vetëm manualisht në Supabase SQL Editor (ose me Supabase CLI nëse ekipi e vendos më vonë).

## Variabla mjedisi (aplikacioni)

Vendos në `.env.local` (jashtë Git):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_KEY` (publishable / anon — jo service role)

## Pyetje vetëm-lexim (`queries/`)

| Skedar | Përmbajtje |
|--------|------------|
| [`queries/kontrolli_databazes.sql`](queries/kontrolli_databazes.sql) | Audit para migrimeve (tabela, RLS, kolona). **Vetëm lexim.** |
| [`queries/diagnostikimi_porosive.sql`](queries/diagnostikimi_porosive.sql) | Diagnostikim porosish (dev/ops). **Vetëm lexim.** |

**Para Fazës 3 / migrimeve të reja:** ekzekuto `kontrolli_databazes.sql` dhe ruaj rezultatet. Auth → sigurohu që konfirmimi i emailit përputhet me nevojën e kursit (shih [`docs/projekti/DOKUMENTIM-J6.md`](../docs/projekti/DOKUMENTIM-J6.md)).

## ⚠️ Rend i ekzekutimit të migrimeve

**Ky rend vlen vetëm për databazë të re. Mos i riekzekuto** skedarët në databazën ekzistuese: migrimet e vjetra i kthejnë funksionet në versione të vjetra.

Rendi 1–31 dhe seed-i u provuan më 25 dhjetor 2026 në një Postgres bosh (PGlite), me pjesët e Supabase-it të imituara. **Nuk u provuan:** `pg_cron` dhe kujtesat e planifikuara. Webhook-u që thërret `send-push` nuk krijohet nga migrimet; shtohet te Dashboard.

Ekzekuto skedarët në `migrations/` **në këtë rend** (një nga një, verifiko pas çdo hapi):

1. `profilet.sql`
2. `produktet_kolonat.sql`
3. `produktet_siguria.sql`
4. `profilet_roli_adminit.sql`
5. `produktet_zgjerimi.sql`
6. `porosite_tabelat.sql`
7. `porosite_siguria.sql`
8. `porosite_krijimi.sql`
9. `korrieret_dhe_statuset.sql` — **vetëm pas** 4–8 (`orders`, `create_order`, RLS Faza 4)
10. `porosite_dhe_restoranti_zgjerimi.sql`
11. `profilet_telefoni.sql`
12. `lokacioni.sql`
13. `porosite_krijimi_me_lokacion.sql`
14. `njoftimet_tabelat.sql`
15. `njoftimet_trigger.sql`
16. `njoftimet_kujtesat.sql`
17. `rolet_e_perdoruesve.sql`
18. `korrieret_porosite_e_lira.sql`
19. `korrieret_perditesimi.sql`
20. `restoranti_cilesimet.sql`
21. `llogaria_fshirja.sql`
22. `produktet_cmimet_ne_cent.sql`
23. `njoftimet_rregullimi_trigger.sql`
24. `porosite_pa_shkrim_direkt.sql` — hiq UPDATE direkt të adminit mbi `orders`; revoke UPDATE për `authenticated` dhe INSERT/UPDATE/DELETE për `anon`
25. `porosite_anulimi_klientit.sql` — heq trigger-in që bllokonte `cancel_my_order`; revoke INSERT/UPDATE/DELETE edhe për `authenticated`.
26. `porosite_lirimi_nga_korrieri.sql` — RPC `admin_release_order`; mbron korrierin me dërgesë aktive.
27. `njoftimet_token_pajisjes.sql` — vetëm token Expo; RPC `register_push_token`.
28. `porosite_kufijte.sql` — më së shumti 3 porosi `pending` për përdorues; kufij gjatësie për emrin, adresën dhe udhëzimet.
29. `privatesia_korrieri_dhe_fshirja.sql` — korrieri lexon porosinë vetëm gjatë dërgesës dhe 24 orë pas; kufizime për `delete_my_account`.
30. `gjurmimi_lejet_e_korrierit.sql` — rikthen lejet dhe politikat e `courier_locations`.
31. `profilet_politika_e_perditesimit.sql` — heq politikën rekursive që bllokonte ruajtjen e profilit.
32. `njoftimet_kufiri.sql` — çdo përdorues mban më së shumti 50 njoftime.
33. `porosite_adresa_me_shkrim.sql` — `create_order` pranon dërgesë me adresë të shkruar pa pikë në hartë.

### Pas migrimit 24 (`porosite_pa_shkrim_direkt.sql`)

1. Si admin (JWT ose **Run as user**), provo `update public.orders set status = 'delivered' where id = '<uuid>'` — duhet të **dështojë**.
2. Në app: checkout, ndryshim statusi admin, claim/korrier, anulim, fshirje llogarie.
3. Opsional: `node --env-file=.env.test.local scripts/test-porosi-integration.mjs`

### Pas Fazës 3 (profilet → produktet_siguria)

1. Regjistro një përdorues në app, pastaj në SQL Editor:
   ```sql
   update public.profiles
   set role = 'restaurant_admin'
   where id = (select id from auth.users where email = 'email-i-yt@example.com');
   ```
2. Testo pa login: `select id, name from products where is_available = true;`
3. Dokumento datën e ekzekutimit në shënimet e ekipit (p.sh. commit ose `docs/projekti/`).

**Jo në Faza 3:** `orders`, `order_items` në DB (branding mbetet në `src/config/restaurant.ts`).

### Pas Fazës 5 (`korrieret_dhe_statuset.sql`)

- Verifiko funksionet: `is_driver`, `list_available_delivery_orders`, `claim_order`, `set_delivery_status`
- Verifiko Realtime për `orders` dhe `courier_locations`
- Cakto korrier: `update profiles set role = 'driver' where id = '...'`

`profiles_role_check` duhet të lejojë `customer`, `restaurant_admin`, `driver`. Korrieri para claim: vetëm `list_available_delivery_orders()` (`id`, `total_cents`, `created_at`).

## Tabela e migrimeve

| # | Skedar | Çfarë bën | Skedar i vjetër |
|---|--------|-----------|-----------------|
| 1 | `migrations/profilet.sql` | `profiles`, trigger regjistrimi, RLS | `migrations/20241209100000_phase3_profiles.sql` |
| 2 | `migrations/produktet_kolonat.sql` | Kolona/tabela `products`, `image_url` | `migrations/20241209110000_phase3_products_columns.sql` |
| 3 | `migrations/produktet_siguria.sql` | Lexim publik + shkrim admin | `migrations/20241209120000_phase3_products_rls.sql` |
| 4 | `migrations/profilet_roli_adminit.sql` | Helper + role admin | `migrations/phase4/01_helpers_and_profiles.sql` |
| 5 | `migrations/produktet_zgjerimi.sql` | Oferta, policy produkte | `migrations/phase4/02_products_extend_and_policies.sql` |
| 6 | `migrations/porosite_tabelat.sql` | Skema `orders` / `order_items` | `migrations/phase4/03_orders_schema.sql` |
| 7 | `migrations/porosite_siguria.sql` | RLS porosish | `migrations/phase4/04_orders_policies.sql` |
| 8 | `migrations/porosite_krijimi.sql` | RPC `create_order` | `migrations/phase4/05_create_order_function.sql` |
| 9 | `migrations/korrieret_dhe_statuset.sql` | Korrier, statuse, `courier_locations`, RPC | `migrations/phase5/01_courier_tracking_and_statuses.sql` |
| 10 | `migrations/porosite_dhe_restoranti_zgjerimi.sql` | Fulfillment, statuse v2, `restaurant_settings` | `rregullimet-finale.sql` |
| 11 | `migrations/profilet_telefoni.sql` | Telefon + adresë profili | `migrations/20261213_a5_profile_phone.sql` |
| 12 | `migrations/lokacioni.sql` | Koordinata, `courier_locations` (klient) | `lokacioni.sql` |
| 13 | `migrations/porosite_krijimi_me_lokacion.sql` | `create_order` me lokacion | `lokacioni-create-order.sql` |
| 14 | `migrations/njoftimet_tabelat.sql` | `push_tokens`, `notifications` | `njoftimet-tabelat.sql` |
| 15 | `migrations/njoftimet_trigger.sql` | Trigger-at e njoftimeve | `njoftimet-trigger.sql` |
| 16 | `migrations/njoftimet_kujtesat.sql` | Kujtesa të vonuara me **pg_cron** (porosi në pritje / gati) | `njoftimet-kujtesat.sql` |
| 17 | `migrations/rolet_e_perdoruesve.sql` | RPC `set_user_role` | `migrations/20261215_a9_set_user_role.sql` |
| 18 | `migrations/korrieret_porosite_e_lira.sql` | Lista porosive të lira (vetëm dërgesë) | `migrations/20261215_a10_list_available_delivery_fulfillment.sql` |
| 19 | `migrations/korrieret_perditesimi.sql` | Admin përditëson profilin e korrierit | `migrations/20261217_admin_update_driver_profile.sql` |
| 20 | `migrations/restoranti_cilesimet.sql` | Admin përditëson `restaurant_settings` | `migrations/20261217_restaurant_settings_admin_update.sql` |
| 21 | `migrations/llogaria_fshirja.sql` | Fshirja e llogarisë së përdoruesit | `migrations/20261218_delete_my_account.sql` |
| 22 | `migrations/produktet_cmimet_ne_cent.sql` | Backfill `price_cents` | `migrations/20261223_backfill_price_cents.sql` |
| 23 | `migrations/njoftimet_rregullimi_trigger.sql` | Rregullim trigger INSERT porosi (njoftim) | `migrations/20261223_fix_njoftim_trg_order_insert_return.sql` |
| 24 | `migrations/porosite_pa_shkrim_direkt.sql` | Pa shkrim direkt mbi `orders` nga klienti API (vetëm RPC) | — |
| 25 | `migrations/porosite_anulimi_klientit.sql` | Klienti mund ta anulojë porosinë `pending` | — |
| 26 | `migrations/porosite_lirimi_nga_korrieri.sql` | Admini e liron porosinë nga korrieri; korrieri me dërgesë aktive nuk humb rolin | — |
| 27 | `migrations/njoftimet_token_pajisjes.sql` | Fshin token-at jo-Expo; token-i i pajisjes kalon te llogaria aktuale | — |
| 28 | `migrations/porosite_kufijte.sql` | Trigger: deri 3 porosi `pending` për përdorues; gjatësia e emrit, adresës dhe udhëzimeve | — |
| 29 | `migrations/privatesia_korrieri_dhe_fshirja.sql` | Afati 24-orësh i korrierit; fshirja e llogarisë refuzohet me porosi të hapur ose për adminin e fundit | — |
| 30 | `migrations/gjurmimi_lejet_e_korrierit.sql` | Lejet, politikat, triggeri dhe Realtime për pozicionin e korrierit | — |
| 31 | `migrations/profilet_politika_e_perditesimit.sql` | Ruajtja e profilit pa rekursion; roli mbrohet nga lejet e kolonave | — |
| 32 | `migrations/njoftimet_kufiri.sql` | Trigger: më së shumti 50 njoftime për përdorues | — |
| 33 | `migrations/porosite_adresa_me_shkrim.sql` | Dërgesa me adresë të shkruar, pa koordinata të detyrueshme | — |

**Gjendja në live:** migrimet 32 dhe 33 u ekzekutuan nga pronari (konfirmuar më 29 dhjetor 2026).

Repo-ja **nuk** mbajnë gjendje se cili skedar është ekzekutuar në cloud — kontrollo në Dashboard përpara riekzekutimit.

## Seed (`seed/`)

| Skedar | Shënim |
|--------|--------|
| [`seed/menyja_fillestare.sql`](seed/menyja_fillestare.sql) | Të dhëna demo (Urban Bite). **Mund të jetë i vjetruar** — ekzekutohet pas migrimit 31; para ekzekutimit krijo administratorin dhe ndrysho emailin e tij në skedar. Burim: `migrations/phase4/06_seed_urban_bite.sql`. **Jo** pjesë e rendit të migrimeve. |

## Push i largët

- Edge Function: [`functions/send-push`](functions/send-push) — dërgon te Expo Push API; sekretet vetëm në panel (`WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`), jo në app.

## Email-i i rikuperimit të fjalëkalimit

Aplikacioni kërkon kod, prandaj template-i duhet të përmbajë `{{ .Token }}`. Teksti standard i Supabase-it ka vetëm link.

1. **Authentication → Emails → SMTP Settings:** aktivizo SMTP-në e ekipit. Pa të, Supabase dërgon vetëm te anëtarët e ekipit, deri në 2 email-e në orë, dhe projektet e reja falas nuk e ndryshojnë dot template-in. Fjalëkalimi i SMTP-së ruhet vetëm në Dashboard.
2. **Authentication → Emails → Templates → Reset password**
   - Subjekti: `Kodi për fjalëkalimin e ri – Porosia`
   - Përmbajtja:

```html
<h2>Fjalëkalim i ri</h2>
<p>Shkruaje këtë kod në aplikacionin Porosia:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:4px">{{ .Token }}</p>
<p>Nëse nuk e kërkove ti, mos bëj asgjë. Mos ia trego kodin askujt.</p>
```

3. **Authentication → Providers → Email:** gjatësia e kodit 6. Aplikacioni pranon 6–10 shifra.

## Dokumentacion i vjetër J6

SQL origjinale J6 (`supabase/j6/*.sql`) **nuk** janë në këtë repo; përshkrimi mbetet në [`docs/projekti/DOKUMENTIM-J6.md`](../docs/projekti/DOKUMENTIM-J6.md). Mos supozo që policy-t J6 janë aplikuar në cloud.

## Dokumentacion projekti

- [`docs/projekti/`](../docs/projekti/) — dokumentim universiteti / ekipi