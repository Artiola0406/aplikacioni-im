# Audit i projektit — Faza 1

**Data:** 9 dhjetor 2026  
**Qëllimi:** Kuptim i plotë i aplikacionit ekzistues para refaktorimit drejt një aplikacioni me **një restorant**, porosi dhe dorëzim.  
**Kufizimi i kësaj faze:** Vetëm dokumentacion; asnjë ndryshim në kod burimor, bazën e të dhënave, varësitë ose Git.

---

## Përmbledhje ekzekutive

Aplikacioni është një projekt **Expo SDK 58** (TypeScript, Expo Router) për porosi ushqimi, me backend të planifikuar në **Supabase** (Auth + tabela `products`). Sot ekzistojnë **dy rrjedha të ndara**:

1. **UI “delivery” (mock)** — lista me 4 restorante, menu lokale, shportë, checkout demo; kjo është rruga kryesore pas hyrjes.
2. **UI Supabase (J6)** — listim/shtim/detaj produktesh nga tabela `products`; ekranet janë të regjistruara në router por **nuk lidhen** me navigimin kryesor dhe **nuk lidhen** me shportën.

Autentifikimi me email/fjalëkalim është funksional (`src/auth/`, `Stack.Protected` në `src/app/_layout.tsx`), por **i gjithë përmbajtja kryesore kërkon sesion** — kjo është në kundërshtim me kërkesën “shfletim publik i menusë pa hyrje”. Porositë, statusi, historiku, rolet (admin/korrier), harta dhe ndjekja janë **të papërfunduara ose të munguara**. Funksionaliteti **AI** për lëndën universitare **nuk ekziston** në kod; mbetje të idesë së kuizit janë në `src/app/IDETE.md`.

Refaktorimi duhet të unifikojë menynë nga Supabase, të ristrukturojë guards e navigimit, të shtojë skemën `orders` dhe rolet, dhe të pastrojë të dhënat mock multi-restaurant.

---

## 1. Arkitektura aktuale e projektit

### 1.1 Struktura e dosjeve

```
aplikacioni-im-1/
├── app.json                 # Konfigurimi Expo (emër, ikona, plugins, experiments)
├── package.json             # Varësi Expo 58, Supabase, NetInfo, AsyncStorage
├── tsconfig.json            # strict, alias @/* → src/*
├── eslint.config.js         # eslint-config-expo (flat)
├── AGENTS.md, HARTA.md, MODELI.md, DOKUMENTIM-J6.md, README.md, …
├── assets/                  # Ikona, splash, expo.icon
├── scripts/reset-project.js # Skript Expo template
├── docs/
│   └── PROJECT_AUDIT.md     # Ky dokument
└── src/
    ├── app/                 # Të gjitha rrugët (Expo Router)
    │   ├── _layout.tsx      # Stack + SesioniProvider + CartProvider + Stack.Protected
    │   ├── index.tsx        # Redirect sipas sesionit
    │   ├── login.tsx, register.tsx
    │   ├── checkout.tsx
    │   ├── explore.tsx      # Mbërthenë Expo template
    │   ├── meny-supabase.tsx, shto-produkt.tsx
    │   ├── artikull/[id].tsx, restaurant/[id].tsx
    │   ├── (tabs)/          # home, offers, cart, profile
    │   └── IDETE.md         # Ide kuizi/AI (jashtë domenit aktual)
    ├── auth/                # Supabase Auth dhe sesioni
    ├── components/          # UI i ripërdorshëm
    ├── context/             # cart-context, auth-context (adapter)
    ├── data/                # restaurants.ts (mock), produktet.ts (i papërdorur)
    ├── hooks/               # theme, network, color-scheme
    ├── lib/supabase.ts      # Klienti Supabase
    ├── types.ts             # MenuItem, Restaurant, CartItem
    └── constants/theme.ts
```

**Mungesa në depo (por të përmendura në dokumente):**

| Referencë | Gjendja në workspace |
|-----------|----------------------|
| `supabase/j6/*.sql`, `supabase/j6-hyrja-rls.sql` | **0 skedarë** — përshkruhen në `DOKUMENTIM-J6.md`, nuk janë në këtë kopje të projektit |
| `docs/skica.jpg` | Lidhur nga `HARTA.md` — **mungon** |
| `.env.local` | Gitignored — vlerat **nuk** verifikohen nga ky audit |

### 1.2 React Native, Expo dhe TypeScript

| Element | Vlerë / skedar |
|---------|----------------|
| Expo | `~58.0.19` — `package.json` |
| expo-router | `~58.0.26` — `main`: `expo-router/entry` |
| React / RN | `19.3.0` / `0.88.0` |
| TypeScript | `~6.0.3`, `strict: true` — `tsconfig.json` |
| Path aliases | `@/*` → `./src/*` |
| Eksperimente | `typedRoutes`, `reactCompiler` — `app.json` |
| Native folders | Pa `ios/`/`android/` (Continuous Native Generation) |

Komanda të rekomanduara para çdo faze implementimi (nga `AGENTS.md`): `npx.cmd tsc --noEmit`, `npx.cmd expo lint`. `DOKUMENTIM-J6.md` raporton që `expo lint` mund të dështojë për shkak të konfigurimit të ESLint; `expo-doctor` raporton mospërputhje versionesh paketash.

### 1.3 Navigimi dhe ekranet

**Rruga e hyrjes**

- `src/app/index.tsx` — nëse ka sesion → `/(tabs)/home`, përndryshe → `/login`.
- `src/app/_layout.tsx` — dy grupe `Stack.Protected`:
  - Pa sesion: `login`, `register`.
  - Me sesion: `(tabs)`, `checkout`, `restaurant/[id]`, `meny-supabase`, `artikull/[id]`, `shto-produkt`, `explore`.

```mermaid
flowchart TD
  index["index.tsx"]
  login["login / register"]
  tabs["tabs: home, offers, cart, profile"]
  rest["restaurant/id"]
  checkout["checkout"]
  supaMenu["meny-supabase"]
  artikull["artikull/id"]
  shto["shto-produkt"]
  explore["explore"]

  index -->|no session| login
  index -->|session| tabs
  login -->|Protected| tabs
  tabs --> rest
  tabs --> checkout
  tabs -.->|no link in UI| supaMenu
  supaMenu --> artikull
  supaMenu --> shto
```

**Tabela e ekraneve**

| Rruga | Skedar | Qëllimi | Lidhja me produktin final |
|-------|--------|---------|---------------------------|
| `/` | `index.tsx` | Redirect auth | **Modifiko** — duhet hyrje publike te menuja |
| `/login` | `login.tsx` | Hyrje | **Ruaj** (ritregullo vizitorin) |
| `/register` | `register.tsx` | Regjistrim | **Ruaj** |
| `/(tabs)/home` | `(tabs)/home.tsx` | Lista restorantesh mock | **Modifiko/Hiq** — një restorant |
| `/(tabs)/offers` | `(tabs)/offers.tsx` | Oferta mock | **Modifiko/Hiq** |
| `/(tabs)/cart` | `(tabs)/cart.tsx` | Shporta | **Ruaj** |
| `/(tabs)/profile` | `(tabs)/profile.tsx` | Profili | **Zgjero** — historiku porosish |
| `/restaurant/[id]` | `restaurant/[id].tsx` | Menu mock + shtim në shportë | **Zëvendëso** me menu Supabase |
| `/checkout` | `checkout.tsx` | Pagesa / adresë | **Modifiko** — kërko auth, ruaj porosi |
| `/meny-supabase` | `meny-supabase.tsx` | Menu DB | **Bashko** në rrjedhën kryesore |
| `/artikull/[id]` | `artikull/[id].tsx` | Detaj DB | **Modifiko** — shportë + UI i unifikuar |
| `/shto-produkt` | `shto-produkt.tsx` | Insert produkt | **Modifiko** — vetëm admin |
| `/explore` | `explore.tsx` | Template Expo | **Hiq** (fazë pastrimi) |

### 1.4 Komponentët e ripërdorshëm

| Komponent | Skedar | Përdorimi aktual | Rekomandim |
|-----------|--------|------------------|------------|
| `RestaurantCard` | `src/components/RestaurantCard.tsx` | home, offers | Hiq ose zëvendëso me header restoranti të vetëm |
| `MenuItemCard` | `src/components/MenuItemCard.tsx` | `restaurant/[id].tsx` | Ruaj për menynë e unifikuar |
| `KartaProduktit` | `src/components/KartaProduktit.tsx` | `meny-supabase.tsx` | Bashko stil me `MenuItemCard` ose hiq |
| `FloatingCartBar` | `src/components/FloatingCartBar.tsx` | menu restoranti | Ruaj |
| `QuantityStepper` | `src/components/QuantityStepper.tsx` | shporta | Ruaj |
| `BottomActionBar` | `src/components/BottomActionBar.tsx` | — | Kontrollo përdorim |
| `GjendjaBosh` | `src/components/GjendjaBosh.tsx` | home, offers, cart | Ruaj |
| `GjendjaPaRrjet` | `src/components/GjendjaPaRrjet.tsx` | home, offers | Ruaj; shto te ekranet Supabase |
| `GjendjaGabim` | `src/components/GjendjaGabim.tsx` | **Asnjë import** | Lidho ose hiq |
| `GjendjaNgarkimi` | `src/components/GjendjaNgarkimi.tsx` | **Asnjë import** | Lidho ose hiq |
| `themed-*`, `animated-icon`, `app-tabs`, `explore` | `src/components/` | `explore.tsx`, web | Hiq me template |
| `ButoniDil` | `src/auth/ButoniDil.tsx` | profil, meny-supabase | Ruaj |

### 1.5 Kontekstet dhe hook-et

| Modul | Skedar | Përshkrim |
|-------|--------|-----------|
| Shporta | `src/context/cart-context.tsx` | `useReducer`, pa persistencë |
| Auth adapter | `src/context/auth-context.tsx` | `useSesioni()` + `signOut`; `isGuest` gjithmonë `false` |
| Sesioni | `src/auth/sesioni.tsx` | `SesioniProvider`, `onAuthStateChange`, `lexoSesioni` |
| Rrjeti | `src/hooks/use-network-state.ts` | `@react-native-community/netinfo` |

---

## 2. Funksionaliteti ekzistues dhe statusi i implementimit

### 2.1 Autentifikimi dhe integrimi Supabase

**Klienti:** `src/lib/supabase.ts`

- `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY`
- `AsyncStorage` për sesionin; rifreskim token sipas `AppState` (jo web)

**Veprimet Auth:** `src/auth/hyrja.ts`

- `regjistrohu`, `kyçu`, `dil`, `lexoSesioni`
- Përkthim gabimesh në shqip (`mesazhAuth`, `shpjegoGabiminSupabase`)

**UI:** `src/auth/hyrja.tsx` (formular hyrjeje), `login.tsx`, `register.tsx`, `ButoniDil.tsx`

**Zëvendësues offline:** `src/auth/hyrja-offline.ts` — **nuk** importohet nga aplikacioni.

**Status:** Implementim i mirë për hyrje/regjistrim/dalje; **nuk** mbështet ende role, profile të zgjeruara, ose hyrje si vizitor.

### 2.2 Tabelat e databazës (sa është e dukshme nga kodi)

| Tabelë | Kolona të përdorura në kod | RLS / politika |
|--------|------------------------------|----------------|
| `products` | `id`, `name`, `description`, `price`, `category`, `is_available` | **Nuk verifikohet** nga repo; `MODELI.md` / J6 përmend `pronari_id` dhe policy për pronar |

**Nuk ka referenca në kod për:** `orders`, `order_items`, `restaurants`, `profiles`, tabela korrieri, realtime tracking.

**Skedarët SQL J6** që përshkruhen në `DOKUMENTIM-J6.md` (mbyllja e `anon`, `pronari_id`, tri policy) **mungojnë** nga workspace-i aktual; duhet kontrolluar në panelin Supabase nëse janë ekzekutuar diku tjetër.

### 2.3 Restorante dhe produkte

**Mock (rrjedha aktive):**

- `src/data/restaurants.ts` — **4** restorante me menu të plota (`MenuItem`, `priceCents`)
- `src/types.ts` — `Restaurant`, `MenuItem`, `CartItem`
- Ekranet: `(tabs)/home.tsx`, `(tabs)/offers.tsx`, `restaurant/[id].tsx`

**Supabase (rrjedha e izoluar):**

- `meny-supabase.tsx` — `select` nga `products`, renditje sipas kategorisë/emrit
- `artikull/[id].tsx` — detaj i një produkti
- `shto-produkt.tsx` — `insert` pa `pronari_id` në payload

**Të dhëna të papërdorura:** `src/data/produktet.ts` — array statik shqip; **asnjë import** në `src/`.

**Mospërputhje:** çmimet mock janë në **cent**; UI Supabase shfaq `price` si **€** me `.toFixed(2)`. UUID në DB vs id string në mock.

### 2.4 Shporta

- **Skedar:** `src/context/cart-context.tsx`
- Veprime: shtim, ndryshim sasie, heqje, pastrim; `restaurantId` në state
- **Nuk** ruhet në AsyncStorage / Supabase
- UI: `(tabs)/cart.tsx`, `FloatingCartBar` në `restaurant/[id].tsx`
- Tarifa dërgese në shportë: **fikse 300** cent në `cart.tsx`, ndërkohë që mock data ka `deliveryFeeCents` për restorant

### 2.5 Porositë dhe checkout

- **Skedar:** `src/app/checkout.tsx`
- Formular: emër, telefon, adresë, shënime; pagesa kryesisht “para në dorë” (të tjerat “Së shpejti”)
- `handleSubmit`: validim; kontroll auth (`isAuthenticated` / `isGuest`); pastaj **`setTimeout` demo** — pastron shportën, `Alert` “Porosia u dërgua (demo)”, **pa** thirrje Supabase
- **Nuk** ka ekran statusi porosie, historik, ose përditësim nga restoranti/korrieri

### 2.6 Dorëzimi dhe ndjekja

- **Nuk** implementohet në kod
- `HARTA.md` dhe `AGENTS.md` e listojnë hartën/GPS si jashtë MVP fillestar; kërkesa e re e produktit përfshin **ndjekje të simuluar me hartë dhe ETA** — do të kërkojë ekran të ri, state porosie dhe varësi harte (p.sh. modul Expo Maps)

### 2.7 Funksionaliteti AI (kursi universitar)

- **Nuk** ka biblioteka AI, Edge Functions, ose ekrane në kod
- `src/app/IDETE.md` përmban ide **kuizi / flashcards / plan përsëritjeje** nga shënimet — mbetje nga ide tjetër projekti
- Për të përmbushur kërkesën e lëndës, duhet **definuar** veçmas (p.sh. rekomandim ushqimi, asistent porosie, përmbledhje menuje) dhe implementuar në fazë të dedikuar, me çelës API jashtë klientit

### 2.8 Trajtimi i gabimeve dhe gjendjet e ngarkimit

| Zona | Sjellja |
|------|---------|
| Auth | Mesazhe shqip në `hyrja.ts`; loading në `sesioni.tsx` dhe `_layout.tsx` me “Provo përsëri” |
| Produkte Supabase | `shpjegoGabiminSupabase`; loading/error inline në `meny-supabase`, `artikull` |
| Mock home/offers | `GjendjaPaRrjet`, `GjendjaBosh`; banner offline |
| Checkout / cart | `Alert.alert` me tekst shqip (jo gjithmonë i njëjti pattern me `hyrja.ts`) |
| `GjendjaGabim` / `GjendjaNgarkimi` | Të krijuara por **të palidhura** |

---

## 3. Çfarë duhet ruajtur

| Areat | Arsyeja |
|-------|---------|
| `src/auth/hyrja.ts`, `sesioni.tsx`, `hyrja.tsx`, `ButoniDil.tsx` | Auth i qëndrueshëm dhe mesazhe shqip |
| `src/lib/supabase.ts` | Konfigurim i saktë sesioni RN |
| `src/context/cart-context.tsx` | Logjikë e qartë shporte; shto persistencë më vonë nëse duhet |
| UI tabs (`(tabs)/_layout.tsx`), stil kartash, `MenuItemCard`, `QuantityStepper`, `FloatingCartBar` | Bazë UX për përdorues të të gjitha moshave |
| `GjendjaBosh`, `GjendjaPaRrjet` | Pattern i mirë për bosh/rrjet |
| `login.tsx` / `register.tsx` (strukturë vizuale) | Riorganizo guards, jo rindërtim nga zero |
| Dokumentacioni produkti: `HARTA.md`, `AGENTS.md`, `MODELI.md` | Udhëzime ekipi (përditësohet me kalimin e fazave) |

---

## 4. Çfarë duhet modifikuar

| Zona | Ndryshimi i nevojshëm | Skedarë kryesorë |
|------|----------------------|------------------|
| Guards navigimi | Menu publike pa login; auth vetëm para konfirmimit të porosisë dhe për historik | `_layout.tsx`, `index.tsx`, `login.tsx` |
| Burimi i menusë | Një restorant, produktet nga Supabase (jo 4 mock) | `home.tsx`, `restaurant/[id].tsx` ose zëvendësim me `meny-supabase` |
| Detaj produkti | Shtim në shportë, njësi çmimi të unifikuara, imazhe | `artikull/[id].tsx`, `types.ts` |
| Checkout | `insert` në `orders` + `order_items`; vetëm përdorues i kyçur | `checkout.tsx` |
| Profil | “Porositë e mia” funksionale | `profile.tsx` + ekran i ri |
| RLS / produkte | Lexim publik për menu; shkrim vetëm admin | SQL Supabase (jashtë kësaj faze) |
| Tarifa dërgese | Një burim të dhënash (restaurant config) | `cart.tsx`, `checkout.tsx` |
| `useAuth` / vizitor | Ose hiq `isGuest` ose implemento guest session për shportë | `auth-context.tsx`, `checkout.tsx` |
| Lidhje “Harrove fjalëkalimin?” | Destinacion i saktë (reset flow) | `login.tsx` |

---

## 5. Çfarë mund të hiqet në faza të ardhshme (pas varësive)

| Element | Skedar | Kushti |
|---------|--------|--------|
| Multi-restaurant mock | `src/data/restaurants.ts` (pjesa multi), `RestaurantCard` në home | Pas P3 — menu Supabase funksionale |
| `src/data/produktet.ts` | i papërdorur | Kur asnjë import |
| `explore.tsx` + komponentë template | `explore.tsx`, `animated-icon`, etj. | Pas heqjes nga `_layout.tsx` |
| `src/app/IDETE.md` | kuiz | Zhvendos te dokumentacion kursi ose fshi |
| `meny-supabase.tsx` si rrugë e veçantë | pas bashkimit në një ekran menu | |
| `hyrja-offline.ts` | nëse nuk nevojitet për test | |

**Mos hiq** `checkout` ose `cart-context` para se porositë të persistojnë.

---

## 6. Funksionalitet i munguar (krahasuar me qëllimin final)

| Kërkesë | Gjendja |
|---------|---------|
| Një restorant vetëm | Mungon — 4 mock |
| Shfletim publik i menusë | Mungon — `Stack.Protected` për të gjitha tabs |
| Detaje produkti + shportë nga DB | Pjesërisht — vetëm mock ka shportë |
| Auth obligative para porosisë | E kundërta sot — auth para gjithçkaje |
| Llogari klienti + historik porosish | Mungon — placeholder në profil |
| Administrim restoranti | Mungon — insert i hapur pa rol |
| Rol korrieri | Mungon |
| Menaxhimi i statusit të porosisë | Mungon |
| Ndjekje e simuluar (hartë + ETA) | Mungon |
| Mesazhe shqip konsistente për të gjitha dështimet | Pjesërisht |
| AI për lëndën | Mungon |
| Njoftime push, pagesa online, GPS real | Jashtë qëllimit / dokumentuar si non-MVP |

---

## 7. Probleme teknike ekzistuese

| # | Problem | Vendndodhja |
|---|---------|-------------|
| 1 | Dy stack-e produkti të palidhura | Mock vs `meny-supabase` / `artikull` |
| 2 | Vizitori i reklamuar por i bllokuar | `login.tsx` vs `_layout.tsx` |
| 3 | `isGuest` i pavlefshëm | `auth-context.tsx`, `checkout.tsx` |
| 4 | Checkbox “Më mbaj të kyçur” pa efekt | `login.tsx` |
| 5 | Link reset fjalëkalimi → `/register` | `login.tsx` |
| 6 | `meny-supabase` pa lidhje UI | grep `router.push` |
| 7 | Shporta nuk lidhet me produktet Supabase | `artikull/[id].tsx` |
| 8 | Çmim cent vs € | `types.ts` / `restaurants.ts` vs `artikull` |
| 9 | Delivery fee jo konsistent | `cart.tsx` vs mock/checkout |
| 10 | ESLint / version skew | `eslint.config.js`, `package.json`, `DOKUMENTIM-J6.md` |
| 11 | `eslint` në `dependencies` jo `devDependencies` | `package.json` |
| 12 | SQL J6 në dokumentacion por jo në repo | `DOKUMENTIM-J6.md` |
| 13 | Konflikt model J6 (`pronari_id`, lexim vetëm pronari) vs menu publike | `MODELI.md` |

---

## 8. Ndryshime të mundshme në databazë (rekomandim për fazat e ardhshme)

> **Nuk** ekzekutohen në Fazën 1. Verifiko gjendjen aktuale në Supabase para migrimit.

### 8.1 Tabela e re ose e zgjeruar

1. **`restaurants`** (1 rresht për MVP)  
   `id`, `name`, `description`, `open_hours`, `delivery_fee_cents`, `image_url`, `lat`, `lng` (për simulim harte)

2. **`products`** (zëvendëson / zgjer)  
   `restaurant_id` FK, `image_url`, çmim në **cent** (integer) ose numeric i qartë; `is_available`  
   Heq ose kufizo përdorimin e `pronari_id` për **lexim** nëse menuja është publike; mbaj kontroll pronësie për **INSERT/UPDATE** admin.

3. **`profiles`**  
   `id` = `auth.users.id`, `role` (`customer` | `restaurant_admin` | `driver`), `full_name`, `phone`, `created_at`  
   Trigger: krijim profile pas `signUp`.

4. **`orders`**  
   `id`, `user_id`, `restaurant_id`, `status` (enum: `pending`, `confirmed`, `preparing`, `out_for_delivery`, `delivered`, `cancelled`),  
   `customer_name`, `phone`, `address`, `notes`, `payment_method` (`cash`),  
   `subtotal_cents`, `delivery_fee_cents`, `total_cents`,  
   `driver_id` nullable, `delivery_progress` / koordinata për simulim, `created_at`, `updated_at`

5. **`order_items`**  
   `order_id`, `product_id`, `product_name` (snapshot), `unit_price_cents`, `quantity`

### 8.2 RLS (orientim)

| Tabelë | Lexim | Shkrim |
|--------|-------|--------|
| `products` (të disponueshme) | `anon` + `authenticated` | `restaurant_admin` |
| `restaurants` | publik | admin |
| `orders` | klienti own; admin të gjitha; driver assigned | klienti create; admin/driver update status |
| `order_items` | përmes policy `orders` | me krijimin e porosisë |
| `profiles` | own + admin | own update; admin për role |

Nëse SQL J6 është aplikuar tashmë, **audit në dashboard** para se të shtohen policy publike.

### 8.3 Varësi me fazat e kodit

- **P2** schema/RLS para **P4** checkout real.
- **P3** unifikim çmimi/imazhe para ruajtjes së `order_items`.
- **P5–P7** kërkojnë `orders.status` dhe opsionalisht fusha gjeo për korrierin.

---

## 9. Varësitë dhe konfigurimi

### 9.1 Varësi kryesore (`package.json`)

- Runtime: `expo`, `expo-router`, `react-native`, `@supabase/supabase-js`, `@react-native-async-storage/async-storage`, `@react-native-community/netinfo`, `expo-image`, `react-native-reanimated`, etj.
- **Mungon:** çdo paketë harte (`react-native-maps` / `expo-maps` sipas SDK 58), çdo SDK AI.

### 9.2 Çështje të njohura

| Çështja | Burimi |
|---------|--------|
| `expo lint` / ESLint flat config | `DOKUMENTIM-J6.md`, `eslint.config.js` |
| ~15 paketa jo në versionin e pritur të SDK 58 | `expo-doctor` në J6 |
| `eslint` si dependency prod | `package.json` |

### 9.3 Variabla mjedisi

| Ndryshore | Përdorimi |
|-----------|-----------|
| `EXPO_PUBLIC_SUPABASE_URL` | `src/lib/supabase.ts` |
| `EXPO_PUBLIC_SUPABASE_KEY` | publishable key — **vetëm** kjo në klient |

---

## 10. Radha e rekomanduar e implementimit (fazat pasuese)

```mermaid
flowchart LR
  P0["P0 Mjete: tsc, lint, expo-doctor"]
  P1["P1 Navigim: menu publike, auth në checkout"]
  P2["P2 DB: restaurant, orders, profiles, RLS"]
  P3["P3 Menu një restorant nga Supabase + shportë"]
  P4["P4 Checkout → ruaj porosi"]
  P5["P5 Statusi + historiku klienti"]
  P6["P6 Admin + korrier + ndryshim statusi"]
  P7["P7 Hartë dhe ETA e simuluar"]
  P8["P8 Funksion AI për kursin"]
  P9["P9 Pastrim mock + template"]

  P0 --> P1
  P1 --> P2
  P2 --> P3
  P3 --> P4
  P4 --> P5
  P5 --> P6
  P6 --> P7
  P8 -.-> P4
  P9 --> P3
```

### Kriteret e pranimit (shkurt)

| Faza | Dalja |
|------|-------|
| P0 | `tsc --noEmit` OK; lint ose dokumentim i përjashtimit; listë përditësimesh paketash |
| P1 | Përdoruesi pa login shikon menu; redirect në login nga checkout |
| P2 | Migrime në Supabase; menu lexohet pa login në telefon |
| P3 | Shtim në shportë nga produktet DB; një restorant |
| P4 | Porosi e re në `orders`; shporta pastrohet pas suksesi |
| P5 | Ekran statusi + lista “Porositë e mia” |
| P6 | Admin ndryshon menu/porosi; korrier sheh dhe përditëson porosi |
| P7 | Ekran ndjekjeje me pozicion të simuluar dhe ETA |
| P8 | Një funksion AI i dokumentuar dhe i demonstrueshëm |
| P9 | Pa `restaurants` mock multi; pa rrugë template të panevojshme |

### Varësi kritike midis fazave

1. **Mos** fshi të dhënat mock (P9) para P1+P3 — përndryshe humbet demo e shportës.
2. **Mos** lidh checkout me DB (P4) para skemës `orders` (P2).
3. **Mos** apliko policy publike në prod pa kontrolluar nëse J6 e ka mbyllur `anon`.
4. P8 mund të paralelizohet pas P4 nëse AI lidhet me porosi/menu, por jo në vend të P5–P7 nëse kërkohen për notë.

---

## Shtojcë A — Inventar i rrugëve (`src/app/`)

`_layout.tsx`, `index.tsx`, `login.tsx`, `register.tsx`, `checkout.tsx`, `explore.tsx`, `meny-supabase.tsx`, `shto-produkt.tsx`, `IDETE.md`, `(tabs)/_layout.tsx`, `(tabs)/home.tsx`, `(tabs)/offers.tsx`, `(tabs)/cart.tsx`, `(tabs)/profile.tsx`, `artikull/[id].tsx`, `restaurant/[id].tsx`.

---

## Shtojcë B — Regjistri i rrezikut

| Rreziku | Ndikimi | Mitigim |
|---------|---------|---------|
| Dy stack-e | Refaktor i dyfishuar, bug UI | P3 unifikon; P9 pastron |
| J6 RLS vs menu publike | Menu e padukshme për anon | Audit Supabase; policy SELECT publike |
| SQL jashtë Git | Humbje procedurash migrimi | Shto `supabase/migrations` në fazë të ardhshme |
| Pa porosi në DB | Demo checkout mashtron testuesit | P4 me prioritet pas P2–P3 |
| AI e papërcaktuar | Vonesë kursi | Specifikim në P8 para zhvillimit |

---

## Shtojcë C — Konfirmim i Fazës 1

- Ky dokument u krijua si **i vetmi artefakt i ri** nën `docs/` për Fazën 1.
- **Asnjë** skedar në `src/`, `package.json`, apo databazë **nuk** u modifikua gjatë kësaj faze dokumentimi.
- Commit i sugjeruar (vetëm dokumentacion, nga përdoruesi):

```
docs: add Phase 1 project audit for single-restaurant refactor

Document current architecture, gaps, and phased implementation order before code changes.
```

---

*Fund i auditit — Faza 1.*

---

## Përditësim: P0 dhe P1 (9 dhjetor 2026)

### P0 — Mjete

| Kontroll | Rezultati |
|----------|-----------|
| `tsc --noEmit` | Kalon |
| `expo lint` | Kalon pas rregullimit të `use-color-scheme.web.ts` |
| `expo-doctor` | Kalon pas `npx expo install --fix` (16 paketa të përditësuara) |

### P1 — Navigim publik

| Ndryshim | Skedar |
|----------|--------|
| Tabs, menu restoranti, `meny-supabase`, `artikull` pa kërkesë hyrjeje | `src/app/_layout.tsx` |
| Hyrja e detyrueshme vetëm për `checkout` dhe `shto-produkt` | `src/app/_layout.tsx` |
| Hapja fillestare → home (jo login) | `src/app/index.tsx` |
| “Shfleto si vizitor” → home | `src/app/login.tsx` |
| Shporta kërkon hyrje para checkout | `src/app/(tabs)/cart.tsx` |
| Checkout me redirect në login nëse s’ka sesion | `src/app/checkout.tsx` |
| Profil: CTA hyrje për vizitorë | `src/app/(tabs)/profile.tsx` |