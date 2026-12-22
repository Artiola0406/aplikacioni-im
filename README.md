# Porosia

<p align="center">
  <img src="assets/images/logo.png" width="120" alt="Logoja e Porosia" />
</p>

**Porosia** është aplikacion mobil për porosi ushqimi nga një restorant lokal (rajoni Skenderaj / Mitrovicë). Klienti shfleton menynë, shton në shportë, zgjedh dërgesë ose marrje në lokal, paguan me para në dorë dhe ndjek statusin deri në dorëzim — pa telefonuar restorantin. Admini menaxhon porositë dhe menunë; korrieri merr dërgesat dhe përditëson statusin.

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88.2-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)

Projekt për lëndën **Zhvillimi i Aplikacioneve Mobile**, UMIB Mitrovicë.

---

## Përmbajtja

1. [Problemi dhe zgjidhja](#problemi-dhe-zgjidhja)
2. [Veçoritë sipas rolit](#veçoritë-sipas-rolit)
3. [Rrjedha e porosisë dhe statuset](#rrjedha-e-porosisë-dhe-statuset)
4. [Arkitektura](#arkitektura)
5. [Databaza](#databaza)
6. [Siguria](#siguria)
7. [Teknologjitë](#teknologjitë)
8. [Struktura e dosjeve](#struktura-e-dosjeve)
9. [Instalimi](#instalimi)
10. [Build me EAS](#build-me-eas)
11. [Testimi](#testimi)
12. [Sfidat teknike](#sfidat-teknike)
13. [Në plan](#në-plan)
14. [Ekipi](#ekipi)
15. [Politika e privatësisë](#politika-e-privatësisë)

---

## Problemi dhe zgjidhja

**Problemi:** Porositë me telefon dhe mesazhe krijojnë paqartësi — klienti nuk di nëse porosia u pranua, kur përgatitet apo kur vjen korrieri.

**Zgjidhja:** Një aplikacion i vetëm ku menuja vjen nga databaza, porosia krijohet me çmime të llogaritura në server, statusi përditësohet nga restoranti/korrieri përmes RPC-ve, dhe klienti sheh ndryshimet në ekran (Realtime, banner, njoftime). Dërgesa përfshen adresë me hartë; gjurmimi i korrierit funksionon kur statusi është «Në rrugë».

---

## Veçoritë sipas rolit

### Klienti (customer)

- Shfletim menuje dhe ofertash pa hyrje; shportë lokale me shënime opsionale për artikull.
- Regjistrim/hyrje, rivendosje fjalëkalimi me kod nga emaili (pa deep link).
- Checkout: dërgesë ose marrje në lokal, pagesë para në dorë, adresë dhe lokacion në hartë (Geoapify + WebView).
- Listë porosish, detaj, anulim nga statusi «Në pritje» (`cancel_my_order`).
- Gjurmim porosie me hartë dhe ETA lokal (Haversine) kur është «Në rrugë».
- Profil: emër, telefon, adresë e ruajtur; fshirje llogarie (`delete_my_account`).
- Njoftime: banner statusi, listë `/njoftimet`, push në build native (fallback lokal në Expo Go).

### Administratori i restorantit (restaurant_admin)

- Panel: porosi në pritje, produkte, hap/mbyll restorant (`restaurant_settings`).
- Menaxhim porosish dhe ndryshim statusi (`admin_set_order_status`).
- CRUD produktesh, oferta, kategori; caktim roli korrier me email (`set_user_role`).
- Lista e korrierëve dhe përditësim profili korrier (`list_couriers`, `admin_update_driver_profile`).

### Korrieri (driver)

- Porosi të disponueshme për dërgesë (`list_available_delivery_orders`).
- Marrje porosie (`claim_order`), status «Në rrugë» / «E dorëzuar» (`set_delivery_status`).
- Dërgim pozicioni GPS në foreground te `courier_locations` gjatë «Në rrugë».

---

## Rrjedha e porosisë dhe statuset

Etiketat në UI janë në shqip; vlerat në databazë janë në anglisht.

### Dërgesë (delivery)

```mermaid
stateDiagram-v2
  direction LR
  [*] --> pending: Klienti krijon porosi
  pending --> preparing: Admini pranon
  pending --> cancelled: Klienti ose admini anulon
  preparing --> ready_for_delivery: Gati për dërgesë
  preparing --> cancelled: Admini anulon
  ready_for_delivery --> on_the_way: Korrieri merr porosinë
  ready_for_delivery --> cancelled: Admini anulon
  on_the_way --> delivered: Korrieri dorëzon
  delivered --> [*]
  cancelled --> [*]
```

### Marrje në lokal (pickup)

```mermaid
stateDiagram-v2
  direction LR
  [*] --> pending: Klienti krijon porosi
  pending --> preparing: Admini
  pending --> cancelled: Klienti ose admini
  preparing --> ready_for_delivery: Gati për marrje
  preparing --> cancelled: Admini
  ready_for_delivery --> delivered: Admini shënon të marrë
  ready_for_delivery --> cancelled: Admini anulon
  delivered --> [*]
  cancelled --> [*]
```

| Vlera në DB | Etiketë në app |
|-------------|----------------|
| `pending` | Në pritje |
| `preparing` | Në përgatitje |
| `ready_for_delivery` | Gati / Gati për marrje |
| `on_the_way` | Në rrugë (vetëm dërgesë) |
| `delivered` | E dorëzuar / E marrë |
| `cancelled` | E anuluar |

Statuset ndryshohen **vetëm** përmes RPC-ve në server, jo me `update` direkt nga klienti.

---

## Arkitektura

```mermaid
flowchart TB
  subgraph app [Aplikacioni Expo Router]
    Tabs[Klienti tabs]
    Admin[Panel admin]
    Courier[Panel korrier]
    WebView[Harta WebView MapLibre]
  end
  subgraph supa [Supabase]
    PG[(Postgres plus RLS)]
    Auth[Auth]
    RT[Realtime]
    EF[Edge Function send-push]
  end
  Geo[Geoapify API]
  ExpoPush[Expo Push API]

  Tabs --> Auth
  Tabs --> PG
  Admin --> PG
  Courier --> PG
  Courier --> RT
  Tabs --> RT
  WebView --> Geo
  Tabs --> Geo
  PG --> EF
  EF --> ExpoPush
```

- **Shtresa UI:** React Native, Expo Router (`src/app`), tema në `src/theme`.
- **Backend:** Supabase (Postgres, Auth, Realtime); logjika e porosisë në RPC `create_order` dhe funksione statusi.
- **Harta:** `react-native-webview` + MapLibre GL JS; gjeokodim Geoapify (pa routing të paguar).
- **Njoftimet:** trigger-a SQL → `notifications` → webhook → `send-push` (vetëm në mjedis të konfiguruar).

---

## Databaza

### Diagrami i relacionit (tabelat kryesore)

```mermaid
erDiagram
  auth_users ||--|| profiles : id
  auth_users ||--o{ orders : user_id
  auth_users ||--o{ push_tokens : user_id
  auth_users ||--o{ notifications : user_id
  orders ||--|{ order_items : order_id
  products ||--o{ order_items : product_id
  orders ||--o| courier_locations : order_id
  orders }o--o| auth_users : courier_id
```

> `auth.users` është skema Auth e Supabase; `restaurant_settings` mban një rresht të vetëm konfigurimi.

### Tabelat

| Tabela | Qëllimi |
|--------|---------|
| `profiles` | Emër, telefon, roli (`customer`, `restaurant_admin`, `driver`), adresa e ruajtur, koordinata të ruajtura, `notifications_enabled` |
| `products` | Menu: çmim, kategori, oferta, foto, disponueshmëri |
| `orders` | Porosi: klient, status, dërgesë/marrje, adresë dhe koordinata, korrier, total në cent |
| `order_items` | Rreshta porosie, emër produkti, sasi, çmim, `note` |
| `restaurant_settings` | Një rresht: emër, telefon, adresë, orar, `is_open` |
| `courier_locations` | Pozicioni i fundit i korrierit për porosi «Në rrugë» |
| `push_tokens` | Token Expo push për pajisje |
| `notifications` | Njoftime in-app të krijuara nga trigger-at |

### RPC dhe funksione të rëndësishme (zgjedhur)

| Funksion | Kush e thërret | Qëllimi |
|----------|----------------|---------|
| `create_order` | Klienti | Krijon porosi, llogarit çmimet, respekton `is_open` dhe minimumin 5 € |
| `cancel_my_order` | Klienti | Anulim nga `pending` |
| `admin_set_order_status` | Admini | Ndryshon statusin sipas rrjedhës |
| `list_available_delivery_orders` | Korrieri | Lista e gatshme për claim |
| `claim_order` | Korrieri | Cakton korrierin |
| `set_delivery_status` | Korrieri | `on_the_way` / `delivered` |
| `set_user_role` | Admini | Cakton `driver` ose role të tjera |
| `delete_my_account` | Klienti | Fshin llogarinë dhe të dhënat e lidhura |
| `set_restaurant_open` | Admini | Hap/mbyll restorantin |
| `admin_update_restaurant_settings` | Admini | Përditëson të dhënat publike të restorantit |

Migrimet dhe skedarët SQL ekzekutohen **manual** në Supabase SQL Editor (shih [Instalimi](#instalimi)).

---

## Siguria

- **Autentifikim:** Supabase Auth (email + fjalëkalim); vetëm çelësi **publishable** në app (`EXPO_PUBLIC_SUPABASE_KEY`).
- **Rolet:** `customer`, `restaurant_admin`, `driver` në `profiles`; korrieri nuk bëhet vetë — admini përdor `set_user_role`.
- **RLS:** Politikat në migrime kufizojnë leximin/shkrimin (p.sh. klienti sheh vetëm porositë e veta; korrieri lexon `courier_locations` vetëm për klientin kur porosia është `on_the_way`).
- **Ndryshime të ndjeshme:** Statusi i porosisë, çmimet dhe roli përditësohen përmes RPC `SECURITY DEFINER`, jo nga klienti.
- **Njoftimet:** Klienti nuk inserton në `notifications`; push pa PII në trupin e mesazhit (sipas implementimit të trigger-ave).

---

## Teknologjitë

| Teknologji | Version (nga `package.json`) | Arsyeja e zgjedhjes |
|------------|------------------------------|---------------------|
| Expo SDK | ~58.1.4 | Zhvillim i shpejtë, EAS, module native të mirëmbajtura |
| React Native | 0.88.2 | Platforma mobile |
| React | 19.3.0 | UI |
| TypeScript | ~6.0.3 | Tipizim dhe mirëmbajtje |
| Expo Router | ~58.1.1 | Navigim file-based, tabs dhe grupe role |
| Supabase JS | ^2.118.0 | Auth, databazë, Realtime nga një shërbim |
| react-native-webview | 14.0.1 | Harta pa `react-native-maps` |
| expo-location | ~58.0.24 | GPS foreground për adresë dhe korrier |
| expo-notifications | ~58.1.12 | Njoftime lokale dhe push në build |
| @react-native-async-storage/async-storage | 2.2.0 | Sesion dhe shportë |

---

## Struktura e dosjeve

```text
aplikacioni-im-1/
├── assets/images/          # Logo, ikona njoftimi
├── docs/                   # Politika e privatësisë (GitHub Pages)
├── src/
│   ├── app/                # Ekranet (Expo Router)
│   ├── components/         # UI dhe harta
│   ├── config/             # restaurant.ts, legal.ts
│   ├── context/            # Auth, shportë, njoftime, profil
│   ├── hooks/
│   ├── lib/                # supabase, lokacioni, njoftimet
│   └── theme/
├── supabase/
│   ├── migrations/         # Migrime fazore
│   ├── functions/send-push/# Edge Function push
│   └── *.sql               # Lokacioni, njoftimet, rregullimet-finale
├── app.json
├── eas.json
└── package.json
```

---

## Instalimi

### Kërkesat

- Node.js LTS dhe npm
- Llogari [Expo](https://expo.dev) (për EAS dhe push token)
- Projekt [Supabase](https://supabase.com) me SQL Editor

### Hapat

1. **Klonimi**

   ```bash
   git clone https://github.com/Artiola0406/aplikacioni-im.git
   cd aplikacioni-im
   npm install
   ```

2. **Variablat e mjedisit** — krijo `.env.local` në rrënjë (mos e commit-o):

   | Emri | Përshkrim |
   |------|-----------|
   | `EXPO_PUBLIC_SUPABASE_URL` | URL e projektit Supabase |
   | `EXPO_PUBLIC_SUPABASE_KEY` | Çelësi publishable (anon) |
   | `EXPO_PUBLIC_GEOAPIFY_API_KEY` | Çelësi klient për hartë/gjeokodim |

3. **Migrimet Supabase** (rend i rekomanduar, një herë secili skedar):

   - Faza 3: `20241209100000_phase3_profiles.sql` → `20241209110000_phase3_products_columns.sql` → `20241209120000_phase3_products_rls.sql`
   - Faza 4: skedarët në `supabase/migrations/phase4/` (01 → 05)
   - Faza 5: `migrations/phase5/01_courier_tracking_and_statuses.sql`
   - `supabase/rregullimet-finale.sql`
   - `supabase/lokacioni.sql` dhe `supabase/lokacioni-create-order.sql` (zëvendëson/ përditëson `create_order` me koordinata)
   - Opsionale sipas nevojës: `20261213_a5_profile_phone.sql`, `20261215_a9_set_user_role.sql`, `20261217_*`, `20261218_delete_my_account.sql`
   - Njoftimet: `njoftimet-tabelat.sql`, `njoftimet-trigger.sql`, `njoftimet-kujtesat.sql` + deploy `functions/send-push` dhe sekretet në panel

4. **Admin i parë:** pas regjistrimit në app, në SQL Editor:

   ```sql
   update public.profiles
   set role = 'restaurant_admin'
   where id = (select id from auth.users where email = 'emaili-yt@example.com');
   ```

5. **Nisja**

   ```bash
   npx expo start
   ```

   Skano QR me Expo Go (iOS/Android). Për push të plotë dhe FCM, përdor build EAS (jo Expo Go).

---

## Build me EAS

Skedari [`eas.json`](eas.json) përcakton profilet:

| Profili | Dalja | Përdorimi |
|---------|-------|-----------|
| `preview` | APK (Android) | Testim i brendshëm |
| `production` | AAB (Android) | Publikim Play Store; versioni rritet automatikisht |

Komanda shembull:

```bash
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform android --profile production
```

Për iOS kërkohet llogari Apple Developer dhe konfigurim në EAS. `google-services.json` duhet të jetë në rrënjë për Android push (konfigurim klienti).

---

## Testimi

### Kontroll automatik (para çdo dorëzimi)

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

### Skenarë manuale (Expo Go ose build)

| # | Skenari | Pritshmëria |
|---|---------|-------------|
| 1 | Hap menu pa login | Produktet nga Supabase, placeholder pa foto |
| 2 | Shto në shportë, checkout pa login | Ridrejtim te hyrja |
| 3 | Porosi dërgese me adresë në hartë | `create_order` sukses, minimum 5 € |
| 4 | Restorant i mbyllur | Banner dhe checkout i çaktivizuar |
| 5 | Admin ndryshon status | Klienti sheh banner/listë porosish |
| 6 | Korrier claim + «Në rrugë» | Klienti sheh gjurmimin |
| 7 | Anulim nga klient në `pending` | Status `cancelled` |
| 8 | Profil → Politika e privatësisë | Hapet shfletuesi in-app |
| 9 | Fshi llogarinë | Dalje dhe fshirje në Auth |
| 10 | Expo Go / njoftime | Lista dhe lokale; push i largët i kufizuar |

---

## Sfidat teknike

| Sfida | Zgjidhja në projekt |
|-------|---------------------|
| Harta në Expo Go pa native maps | WebView + MapLibre GL JS + tiles Geoapify |
| Kosto Geoapify | Debounce, cache, reverse geocoding vetëm pas lëshimit të pin-it |
| Statusi pa manipulim nga klienti | RPC dhe trigger-a; `orders_block_customer_sensitive_update` |
| Push në Expo Go | Zbulim mjedisi; njoftime lokale + UI; push i largët në EAS build |
| Një shportë për vizitor dhe të kyçur | `CartContext` + AsyncStorage |
| Rrjedha e roleve pas login | `PostLoginRedirect` në `src/app/index.tsx` |

---

## Në plan

Këto **nuk** janë në MVP-në aktuale të kodit:

- Pagesa online me kartelë
- Panel web për restorantin
- Hyrje Google / Apple
- GPS i korrierit në background / ekran i fikur (kërkon development build të dedikuar)
- Routing me kohë reale nga Geoapify
- Ide M0 (kuiz nga shënimet) në `src/app/IDETE.md` — jashtë aplikacionit Porosia

---

## Ekipi

| Studenti | Kontribut i verifikuar (git) |
|----------|------------------------------|
| **Artiola Qollaku** ([@Artiola0406](https://github.com/Artiola0406)) | Auth, checkout, porosi, admin panel, lokacioni/hartë, gjurmim korrieri, njoftimet (N2), Supabase RPC/SQL |
| **Enis Hetemi** ([@enishe](https://github.com/enishe)) | Tab Ofertat, menaxhim produktesh admin, përmirësime UI profili dhe korrierë |

Lënda: **Zhvillimi i Aplikacioneve Mobile**, UMIB Mitrovicë.

---

## Politika e privatësisë

Faqja publike (burim i vetëm me aplikacionin):

**[https://Artiola0406.github.io/aplikacioni-im/privatesia.html](https://Artiola0406.github.io/aplikacioni-im/privatesia.html)**

Skedari burim: [`docs/privatesia.html`](docs/privatesia.html). Pas merge në `master`, aktivizo GitHub Pages: **Settings → Pages → Branch `master` → folder `/docs`**.

Konstantja në kod: [`src/config/legal.ts`](src/config/legal.ts).