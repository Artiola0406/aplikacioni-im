# Projekti: aplikacion për porosi ushqimi
- Qëllimi: aplikacion mobil për porosi ushqimi nga restorant lokal në Skenderaj/Mitrovicë; klienti shfleton menynë, porosit me para në dorë dhe ndjek statusin deri në dorëzim.
- Puna e vetme: klienti bën një porosi nga menyja deri në dorëzim dhe e sheh statusin pa telefonuar restorantin.
- Stack: Expo SDK 58, Expo Router, TypeScript dhe Supabase.
- Struktura: rrugët në `src/app`, komponentët në `src/components`, klienti Supabase në `src/lib/supabase.ts`.
- Tabela aktuale në Supabase: products (id, name, description, price, category, is_available).
- Statusi i projektit: M0 pjesërisht (mbetje kuizi në `docs/projekti/IDETE.md`). M1: klienti Supabase me çelës publishable. **Faza 3 (kod):** një restorant (`src/config/restaurant.ts`), menu publike nga Supabase në `/(tabs)/home`, shportë e unifikuar, migrime RLS në `supabase/migrations/` — ekzekutimi manual në Dashboard. Navigim publik + auth në checkout/shto-produkt (P1). Toolchain: `tsc`, `expo lint`, `expo-doctor` 20/20 (shih `docs/zhvillimi/PHASE_3_IMPLEMENTATION.md`).
- **Brenda MVP-së (Faza 5+):** roli korrieri (`driver`), statusi i porosisë deri në dorëzim, **Supabase Realtime** për status dhe lokacion, **hartë** me shenjë korrieri; gjurmimi fillon me **simulim** (koordinata të paracaktuara), pastaj GPS real në foreground.
- **Jashtë MVP-së:** paneli web, pagesa online me kartelë, GPS në background / ekran të fikur (kërkon development build).
- **Njoftimet (N2, kod):** tabelat `push_tokens` / `notifications`, trigger-at SQL, Edge Function `send-push`, regjistrim token-i në build (jo Expo Go), lista + toast + `OrderStatusToastProvider` për status porosie.

## Agjenti
- Agjenti që punon në këtë projekt: Cursor (modaliteti Agent).
- Si punon: lexon AGENTS.md para çdo detyre; ndryshon vetëm skedarët që kërkohen; nuk instalon paketa pa nevojë; para çdo ndryshimi që prek Expo lexon dokumentacionin e SDK 58.
- Siguria: asnjëherë nuk vendos çelësa ose fjalëkalime në kod ose në Git; .env.local mbetet jashtë repository-t; përdoret vetëm çelësi publishable i Supabase.
- Rrjedha e punës: një ndryshim i vogël → testim në telefon → përdoruesja lexon diff-in → commit nga përdoruesja.
- Komandat në Windows: npx.cmd, npm.cmd. Para çdo detyre të përfunduar: npx.cmd tsc --noEmit dhe npx.cmd expo lint.
- Rregulla për ndarjen e punës: ky projekt kryhet nga dy studentë; mos ndrysho pjesën e tjetrit pa u njoftuar.

# Projekti: aplikacion për porosi ushqimi

Aplikacion mobil për porosi ushqimi nga një restorant lokal (Skenderaj/Mitrovicë). Klienti e shikon menynë, e shton produktin në shportë, bën porosinë (pagesë me para në dorë) dhe e ndjek statusin deri në dorëzim.

- Puna e vetme: klienti bën një porosi nga menyja deri në dorëzim dhe e sheh statusin pa telefonuar restorantin.
- Stack: Expo SDK 58, Expo Router (rrugët në src/app), TypeScript, Supabase (Postgres, Auth, RLS).
- Gjuha e ndërfaqes: shqip. Në tabela përdoren emra anglisht (products, orders).
- Rregull: ndrysho vetëm çfarë kërkohet, mos instalo biblioteka pa nevojë, mos vendos çelësa në kod.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## VENDIMET E PROJEKTIT (v2): LEXOJE PARA ÇDO DETYRE

EMRI: Porosia. Restorant miks: pizza, burger, sallata, pije, ëmbëlsira.
GJUHA: vetëm shqip standard (jo gegë, jo fjalë angleze në UI). Monedha €, çmimet ruhen në cent.
MARKA: portokalli #F2600C (kryesore), e kuqe #D92D20 (theks). Tema e çelët dhe e errët sipas
telefonit (useColorScheme), me skedar qendror src/theme/. Logoja: assets/images/logo.png (pa shkrim).
Çdo ngjyrë merret nga theme; asnjë ngjyrë e fiksuar në ekrane.
Logoja: vetëm assets/images/logo.png. Mos krijo kopje ose emra të tjerë (logo.png.png etj.).
AppLogo ekziston vetëm te src/components/ui/AppLogo.tsx; importohet nga '@/components/ui'. Mos krijo komponentë UI të dyfishtë jashtë src/components/ui.
Para se të krijosh një komponent të përbashkët, kontrollo nëse ekziston te src/components/ui.

ROLET: customer, restaurant_admin, driver. Korrieri regjistrohet si klient dhe admini e bën
korrier me email (RPC set_user_role). Asnjëherë service-role key në aplikacion.

MARRJA E POROSISË: klienti zgjedh Dërgesë ose Marrje në lokal në checkout
(orders.fulfillment_type = 'delivery' | 'pickup'). Tarifa e dërgesës = 0. Porosia minimale = 5.00 €
(500 cent), kontrollohet në server brenda create_order. Pagesa vetëm para në dorë.

STATUSET (vlerat në DB, etiketat në shqip):
  pending = Në pritje
  preparing = Në përgatitje
  ready_for_delivery = Gati (për pickup: Gati për marrje)
  on_the_way = Në rrugë (vetëm delivery)
  delivered = E dorëzuar (për pickup: E marrë)
  cancelled = E anuluar
Statusi 'confirmed' hiqet.
Rrjedha delivery: pending > preparing > ready_for_delivery > (korrieri claim) on_the_way > delivered.
Rrjedha pickup: pending > preparing > ready_for_delivery > delivered (nga admini).
Anulimi: klienti vetëm nga pending; admini nga pending, preparing, ready_for_delivery.
Statuset ndryshohen vetëm me RPC (admin_set_order_status, claim_order, set_delivery_status,
cancel_my_order), kurrë me update direkt nga aplikacioni.

NUK KA në Expo Go / emulator: push i largët (FCM/APNs) — fallback me njoftime lokale + UI në app.
NUK KA: Google/Apple login, Më mbaj të kyçur, pagesë online. Mos instalo react-native-maps apo @maplibre/maplibre-react-native.
Harta lejohet me react-native-webview, MapLibre GL JS dhe Geoapify; expo-location vetëm në foreground (jo GPS në background / ekran të fikur).

NJOFTIMI (dy shtresa, pa PII në push): (1) `OrderStatusToastProvider` — banner status porosie për klientin
(Realtime `orders` + polling 20 s); (2) tabela `notifications` + Realtime, toast në app (`NjoftimetProvider`),
push i largët përmes Edge Function `send-push` vetëm në build native (Android/iOS) me leje të dhënë.
Dalja nga llogaria fshin token-in e pajisjes nga `push_tokens`.

RESTORANTI: tabela restaurant_settings (një rresht): name, phone, address, hours_text, is_open.
Admini ka çelës Hap/Mbyll restorantin. Kur is_open = false, create_order refuzon dhe klienti sheh
banner 'Restoranti është mbyllur' dhe checkout është i çaktivizuar.

PRODUKTET: fushat: name, description, ingredients, price_cents, category (tekst i lirë), image_url,
is_available, is_offer, offer_price_cents. Çmimi efektiv = offer_price_cents kur is_offer = true,
përndryshe price_cents. Çmimi llogaritet gjithmonë në server (create_order). Kategoritë janë dinamike:
dropdown me kategoritë ekzistuese plus opsioni Kategori e re. Produkti pa foto ose me lidhje të prishur
shfaq placeholder me ikonë (komponenti ProductImage).

SHPORTA: çdo rresht ka shënim opsional (p.sh. pa qepë), që ruhet në order_items.note dhe shfaqet
te admini dhe korrieri.

AUTH: pa konfirmim emaili. Reset i fjalëkalimit me KOD nga emaili (resetPasswordForEmail, verifyOtp
type 'recovery', updateUser), pa deep link. Profili: edito emrin, telefonin dhe adresën e ruajtur
(profiles.default_address) që mbushet automatikisht në checkout.

DASHBOARD I ADMINIT: minimal: numri i porosive në pritje, numri i produkteve, çelësi hap/mbyll.

RREGULLA PUNE PËR CURSOR: mos fshij punë që s'lidhet me detyrën; ndrysho vetëm skedarët e detyrës;
trajto loading, bosh dhe gabim në çdo ekran; pas ndryshimeve ekzekuto npx tsc --noEmit dhe
npx expo lint dhe rregulloji gabimet; Expo SDK 58 (kontrollo API-n para se të përdorësh paketë);
commit me mesazh të qartë.

## Njoftimet — rregulla

- Klienti **nuk shkruan kurrë** te tabela `notifications`; vetëm trigger-at e databazës.
- Asnjë njoftim (push ose lokale) **nuk përmban** adresë, telefon, koordinata ose email.
- Push i largët **nuk provohet** në Expo Go; kodi nuk duhet të prishet atje — përdor fallback lokal (`src/lib/njoftimet/mjedisi.ts`) dhe njoftimet në app (`OrderStatusToastProvider`).
- Të gjitha tekstet e njoftimeve në **shqip standard**.
- Kanalet Android (krijohen në `src/lib/njoftimet/regjistrimi.ts`): `porosi-te-reja`, `dergesa`, `statusi-porosise`, `informim`.
- Trigger-at e njoftimeve **nuk duhet të prishin** transaksionin e porosisë — përdor bllok `EXCEPTION` në SQL.
- Zbulimi i mjedisit: `Constants.executionEnvironment === 'storeClient'` → Expo Go; push i largët vetëm në pajisje fizike jashtë Expo Go dhe jashtë web.
- `app.json`: plugin `expo-notifications` (ikonë 96×96 e bardhë, `color` #F2600C, `defaultChannel` default); `enableBackgroundRemoteNotifications: false` për iOS (pa push në background / ekran të fikur); `android.googleServicesFile` për EAS (`google-services.json` në repo, vetëm konfigurim klienti).
- Çelësat Firebase **service account**: `*firebase-adminsdk*.json`, `*service-account*.json` në `.gitignore` — jo në Git.
- **RLS:** `notifications` — lexim/fshirje vetëm `user_id = auth.uid()`; `push_tokens` — CRUD vetëm për token-et e përdoruesit; insert `notifications` vetëm nga trigger (SECURITY DEFINER).
- **Log prodhim:** asnjë `console.log` në app me token, përmbajtje njoftimi ose PII; Edge Function logjon vetëm statistika (`tokens`, `ok`, `errors`), jo token-e.

### Gjendja aktuale (njoftimet)

**SQL (ekzekutim manual në Supabase):** `supabase/migrations/njoftimet_tabelat.sql`, `njoftimet_trigger.sql`, `njoftimet_kujtesat.sql` (kujtesa të vonuara me pg_cron). Push i largët: Edge Function `send-push`.

**Edge Function:** `supabase/functions/send-push` — dërgon te Expo Push API; kërkon sekretet `WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` në panel (jo në app).

**App:** `PushNjoftimetMount` + `regjistrimi.ts` (leje, kanale, token); `NjoftimetProvider` (lista, badge, toast); `/njoftimet`; `ZileNjoftimet` në header; `CilesimetNjoftimePush` në profile; `prekja.ts` navigon nga tap i push-it.

**Kufizime:** Expo Go = vetëm njoftime lokale + toast; iOS pa `enableBackgroundRemoteNotifications`; push kur app është i mbyllur varet nga OS/Expo (jo garantuar në MVP); leja e refuzuar = pa push, UI mbetet funksionale; pa internet = lista në cache të zbrazët/gabim, Realtime rifillon kur kthehet lidhja; `profiles.notifications_enabled` çaktivizon dërgimin nga serveri.

## Lokacioni — rregulla

Këto rregulla vlejnë për të gjitha detyrat e lokacionit në degën e lokacionit/hartës:

- Ruaj gjithçka ekzistuese; prek vetëm skedarët e nevojshëm.
- E gjithë UI në shqip, tema e çelët/errët, ngjyrat dhe komponentët ekzistues të Porosia.
- TypeScript strict; pas çdo detyre ekzekuto `npx tsc --noEmit` dhe `npx expo lint` dhe rregullo gabimet.
- Asnjë çelës në kod; vetëm `process.env.EXPO_PUBLIC_*`.
- SQL shkruhet në skedar të ri te `supabase/` (idempotent: `IF NOT EXISTS`, `DROP POLICY IF EXISTS`). Agjenti NUK e ekzekuton; përdoruesi ekzekuton në Supabase SQL Editor, me SELECT-e verifikimi.
- Kufiri i Kosovës (afërsisht): west 19.95, south 41.80, east 21.85, north 43.32. Hapja e hartës: qendra [20.9, 42.6], zoom 7.5.
- Kursim i kredite Geoapify: autocomplete me debounce 600 ms, minimumi 3 shkronja, max 5 rezultate, cache në memorie për kërkimet; reverse geocoding vetëm kur përdoruesi e lëshon pin-in (jo gjatë zvarritjes), me cache sipas koordinatave të rrumbullakosura; mos ngarko hartën pa nevojë.
- Çdo detyrë përfundon pa git add/commit/push (përveç kur përdoruesi kërkon një commit audit). Në fund jep raport me 5 pjesë: (1) çfarë ndryshoi, (2) si testohet në iPhone me Expo Go, (3) rezultati i tsc/lint, (4) çfarë mbetet, (5) komandat git dhe mesazhi i commit-it.

### Gjendja aktuale (lokacioni)

**Rrugë në app:** modal `/zgjedh-lokacionin` (picker), `checkout` me `zgjedhja-e-dorezimit`, profili (`saved_lat`, `saved_lng`, `default_address`), detaj admin/korrier me `KartaLokacionitKlientit`, klient `/(tabs)/orders/gjurmo/[id]`, `dev-harta` dhe lidhja në home vetëm me `__DEV__`.

**Komponentë dhe shërbime:** `KosovaMap` + `mapHtml` (WebView MapLibre, Geoapify tiles); `ZgjedhesiLokacionit`; `geoapify.ts` (autocomplete/reverse, cache); `gps.ts` (foreground); `useCourierTracking` (korrier upsert); `useKlientiGjurmimKorrieri` (klient lexon `courier_locations`); `kurrier-shkrimi` / `lexim-korrieri`; `eta-korrieri` (Haversine, pa Routing).

**Baza e të dhënave (ekzekutim manual SQL):** `orders.delivery_lat`, `delivery_lng`, `delivery_address`; profili me koordinata të ruajtura; `courier_locations` (një rresht për porosi, Realtime); RLS: klienti lexon lokacionin e korrierit vetëm kur porosia e vet është `on_the_way`. Skedarë: `supabase/migrations/lokacioni.sql`, `supabase/migrations/porosite_krijimi_me_lokacion.sql`. Rend dhe përshkrim: `supabase/README.md`.

**Kufizime MVP:** gjurmimi i korrierit funksionon vetëm në foreground (aplikacioni i korrierit i hapur); pa GPS në background; pa Geoapify Routing; ETA e klientit llogaritet në klient; trigger në DB pastron `courier_locations` kur porosia kalon në status terminal. Asnjë `console.log` me koordinata në prodhim.
