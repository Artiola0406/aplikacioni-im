# Faza 2 — Baseline teknik dhe gatishmëria Supabase

**Data e kontrollit:** 9 dhjetor 2026  
**Qëllimi:** Bazë e besueshme teknike para arkitekturës së një restoranti të vetëm (Faza 3).  
**Kufizim i kësaj faze:** Vetëm dokumentacion dhe diagnostikë; pa ndryshime në kod aplikacioni, databazë, RLS, varësi, ose Git.

---

## 1. Përmbledhje

| Fusha | Gjendja |
|-------|---------|
| Toolchain (TypeScript, ESLint, Expo Doctor) | **Gjelbër** — të gjitha kontrollet kalojnë |
| Përputhje paketash me Expo SDK 58 | **Gjelbër** — `expo install --check`: up to date |
| Konfigurimi Supabase në klient | **Konsistent** — env dhe Auth si në `src/lib/supabase.ts` |
| Skema live dhe RLS në Supabase | **E paverifikuar** — pa qasje në Dashboard; pa skedarë SQL në repo |

**Rreziku kryesor për Fazën 3:** nuk dihet gjendja reale e tabelës `products`, kolonës `pronari_id` (nëse ekziston), dhe politikave RLS / lejeve `anon` dhe `authenticated`. Aplikacioni lejon shfletim publik në UI (Faza P1), por qasja në të dhëna varet nga Supabase.

---

## 2. Expo dhe përputhshmëria e varësive

### 2.1 Versione kryesore (`package.json`)

| Paketë | Version | Lidhje me stack |
|--------|---------|-----------------|
| `expo` | `~58.1.2` | SDK 58 |
| `expo-router` | `~58.0.35` | Hyrje: `expo-router/entry` |
| `react` / `react-dom` | `19.3.0` | Përputhet me SDK 58 |
| `react-native` | `0.88.1` | Përputhet me SDK 58 |
| `@supabase/supabase-js` | `^2.118.0` | Klient JS; përdorim me AsyncStorage |
| `typescript` | `~6.0.3` | `devDependencies` |
| `@react-native-async-storage/async-storage` | `2.2.0` | Sesion Supabase |
| `@react-native-community/netinfo` | `12.0.1` | Rrjet në home/offers |

Konfigurimi Expo: `app.json` — plugins `expo-router`, splash, font, image; eksperimente `typedRoutes`, `reactCompiler`.

### 2.2 Komanda diagnostike (9 dhjetor 2026)

| Komanda | Kodi daljes | Përmbledhje | Problem real? |
|---------|-------------|-------------|---------------|
| `npx.cmd tsc --noEmit` | 0 | Asnjë gabim tipi | **Jo** |
| `npx.cmd expo lint` | 0 | Asnjë error/warning i raportuar | **Jo** |
| `npx.cmd expo-doctor` | 0 | **20/20** kontrolle, “No issues detected” | **Jo** |
| `npx.cmd expo install --check` | 0 | “Dependencies are up to date” | **Jo** |

> **Shënim:** Pas Fazës P0 (prirë), versionet u përditësuan me `npx expo install --fix`. Paralajmërimet e Fazës 1 për 16 paketa jo-sinkron janë zgjidhur në këtë baseline.

### 2.3 Njoftime dhe çështje jo-bllokuese

| Item | Klasifikim | Veprim i rekomanduar |
|------|------------|----------------------|
| `npm warn Unknown env config "devdir"` | Konfigurim lokal `npmrc` | Opsionale: pastro/përditëso konfigurimin npm në makinë |
| `eslint` + `eslint-config-expo` në `dependencies` (jo `devDependencies`) | Higjienë projekti | Faza e ardhshme me miratim: lëvizje në `devDependencies` |
| `npm audit` — advisory në varësi transitive (p.sh. `cross-spawn`, `minimatch`) | Siguri e zinxhirit të varësive | **Mos** `npm audit fix` pa miratim; vlerëso ndikimin |
| `AGENTS.md` përmend ende lint/versione “të pafunduara” | Borxh dokumentimi | Përditëso në fazë të dedikuar docs (jashtë Fazës 2) |

**Politikë Faze 2:** mos bëhet upgrade i verbër i paketave; baseline aktual është i mjaftueshëm për të vazhduar.

---

## 3. TypeScript dhe ESLint

### 3.1 TypeScript

- Skedar: `tsconfig.json`
- `extends`: `expo/tsconfig.base`
- `strict: true`
- Alias: `@/*` → `./src/*`, `@/assets/*` → `./assets/*`
- `include`: `**/*.ts`, `**/*.tsx`, `.expo/types/**/*.ts`, `expo-env.d.ts` (gjeneruar; në `.gitignore`)

**Rezultat:** `tsc --noEmit` — **kalon**.

### 3.2 ESLint

- Skedar: `eslint.config.js` (flat config)
- Përdor `eslint-config-expo` dhe `defineConfig` nga `eslint/config`
- Ignore: `dist/*`

**Rezultat:** `expo lint` — **kalon**.

---

## 4. Konfigurimi Supabase në aplikacion

### 4.1 Klienti

Skedar: `src/lib/supabase.ts`

```text
createClient(EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})
```

- Import: `react-native-url-polyfill/auto`
- Në platforma jo-web: `AppState` nis/ndal `supabase.auth.startAutoRefresh` / `stopAutoRefresh`

### 4.2 Variabla mjedisi (kërkesa)

| Ndryshore | Përdorim | Sekret? |
|-----------|----------|---------|
| `EXPO_PUBLIC_SUPABASE_URL` | URL e projektit Supabase | Jo (publike në build) |
| `EXPO_PUBLIC_SUPABASE_KEY` | Çelës **publishable** (anon) — jo service role | Publike në build; mos vendos service role në klient |

- Skedari i pritur: `.env.local` (i përjashtuar nga Git sipas `.gitignore`)
- Gjatë `expo lint`, Expo raporton `env: load .env.local` dhe eksport të **emrave** të ndryshoreve — **vlerat nuk u lexuan ose u shfaqen në këtë fazë**

### 4.3 Autentifikimi (shërbime ekzistuese)

| Skedar | Funksione / sjellje |
|--------|---------------------|
| `src/auth/hyrja.ts` | `signUp`, `signInWithPassword`, `signOut`, `getSession`; përkthim gabimesh shqip |
| `src/auth/sesioni.tsx` | `SesioniProvider`, `onAuthStateChange`, ngarkim fillestar sesioni |
| `src/auth/hyrja.tsx` | Formular hyrjeje email/fjalëkalim |
| `src/context/auth-context.tsx` | Adapter `useAuth()` mbi sesion |
| `src/auth/hyrja-offline.ts` | Zëvendësues — **nuk** përdoret nga rrjedha |

**Nuk verifikohet në Fazë 2:**

- A është çaktivizuar konfirmimi i emailit në panelin Supabase (referencë: `docs/projekti/DOKUMENTIM-J6.md`)
- A është çelësi në `.env.local` vërtet publishable key

### 4.4 Pyetje databaze nga kodi (jo RPC, jo Edge Functions)

| Skedar | Operacion | Tabela | Kolona të përdorura në payload/query |
|--------|-----------|--------|----------------------------------------|
| `src/app/meny-supabase.tsx` | `SELECT` + renditje | `products` | të gjitha (`select()`) |
| `src/app/artikull/[id].tsx` | `SELECT` by `id` | `products` | të gjitha |
| `src/app/shto-produkt.tsx` | `INSERT` | `products` | `name`, `description`, `price`, `category`, `is_available` — **pa** `pronari_id` |

Asnjë thirrje tjetër `supabase.from(...)` në `src/`.

---

## 5. Databaza, dokumentacioni dhe RLS

### 5.1 Skedarë SQL në repository

- Kërkim `**/*.sql`: **0 skedarë**
- `docs/projekti/DOKUMENTIM-J6.md` liston skedarë të planifikuar në `supabase/j6/` (p.sh. `02-A-mbyll-deren.sql`, `04-C-kolona-pronari.sql`, `05-C-policy-te-mia.sql`, `j6-hyrja-rls.sql`) — **nuk janë të pranishëm** në këtë workspace

### 5.2 Çfarë dihet nga kodi dhe dokumentet (jo nga Dashboard)

**Tabela e referencuar në aplikacion:**

- `products` — kolona të përdorura: `id`, `name`, `description`, `price`, `category`, `is_available` (shih edhe `AGENTS.md`)

**E dokumentuar në `MODELI.md` / J6 por jo e verifikuar live:**

| Element | Burim | Verifikim live |
|---------|--------|----------------|
| Kolona `pronari_id` në `products` | `MODELI.md`, `DOKUMENTIM-J6.md` | **Jo** |
| RLS aktiv + politika pronësore (lexim/shtim/ndryshim për pronarin) | J6 | **Jo** |
| Revokimi i qasjes `anon` | J6 | **Jo** |
| Trigger Auth → profile | — | **Nuk përmendet** në kod |
| Tabela `orders`, `profiles`, `restaurants` | `HARTA.md`, audit Faza 1 | **Nuk** në kod |

### 5.3 Gjendja e Supabase live

**KJO FAZË NUK KA VERIFIKUAR:**

- Skemën aktuale (kolona, tipe, FK, indekse)
- Politikat RLS ekzistuese
- `GRANT` për `anon` dhe `authenticated`
- Nëse SQL J6 është ekzekutuar më parë në projektin tuaj cloud

Çdo përfundim për këto pika kërkon **ju** (Dashboard → Table Editor / Authentication / Policies, ose SQL Editor me skedarët J6 nëse i keni lokalisht diku tjetër).

```mermaid
flowchart LR
  subgraph repo [Repository]
    appCode[App queries products]
    docsJ6[DOKUMENTIM-J6.md]
    noSql[No SQL files]
  end
  subgraph cloud [Supabase_cloud_unknown]
    schema[Schema and columns]
    rls[RLS policies]
    grants[anon and authenticated]
  end
  appCode --> schema
  docsJ6 -.->|may or may not be applied| rls
  noSql -.->|gap| cloud
```

### 5.4 Konflikt i mundshëm për arkitekturën e re

| Kërkesa e produktit | Drejtimi J6 (dokumentim) |
|---------------------|--------------------------|
| Lexim publik i menusë (pa login) | Mbyllja e `anon` dhe lexim vetëm për pronarin |
| Meny e përbashkët për një restorant | `pronari_id` dhe filtrim pronësor për provë |

`MODELI.md` e pranon: modeli J6 është **provë**, jo modeli përfundimtar i menusë. Faza 3 duhet të **zëvendësojë** ose **ndryshojë** politikat, jo t’i supozojë të aplikuara.

---

## 6. Kërkesa teknike për arkitekturën e re (përgatitje — pa implementim)

| Nevoja | Kërkesë teknike | Gjendja aktuale |
|--------|-----------------|-----------------|
| Lexim publik produkte/menu | RLS `SELECT` për `anon` + `authenticated` ku `is_available = true` (ose ekuivalent) | E panjohur në cloud |
| Krijim porosie | `orders`, `order_items`; `user_id` = `auth.uid()`; INSERT vetëm i kyçur | Nuk ekziston në kod |
| Profile klienti | `profiles` (+ trigger pas signup), telefon, adresë opsionale | Vetëm metadata në regjistrim |
| Administrator restoranti | `profiles.role = restaurant_admin`; policy UPDATE/INSERT produkte dhe menaxhim porosish | Mungon |
| Korrier | `profiles.role = driver`; `orders.driver_id`; përditësim statusi | Mungon |
| Status porosie / dorëzim | Enum status, timestamps, fusha për simulim ETA/geo | Mungon në kod |
| Një restorant | `restaurants` (rresht i vetëm) ose konfigurim; `products.restaurant_id` | Mock: `src/data/restaurants.ts` (4 restorante) |

**Shënim navigimi (pas P1):** UI lejon tabs dhe menu pa sesion; `checkout` dhe `shto-produkt` janë të mbrojtura në `src/app/_layout.tsx`. Gatishmëria e të dhënave duhet të përputhet me këtë model.

---

## 7. Çështje që duhen adresuar para Fazës 3

### 7.1 Të detyrueshme (ju / ekipi)

- [ ] **Audit në Supabase Dashboard:** listo tabelat, kolonat e `products`, a ka `pronari_id`, a është RLS on, cilat policy janë aktive
- [ ] **Test pa login:** hap `meny-supabase` ose query produkte nga telefon pa sesion — a kthen të dhëna apo gabim lejeje?
- [ ] **Test me login:** regjistrim/hyrje, `shto-produkt` — a funksionon insert sipas policy-ve aktuale?
- [ ] **Email confirmation:** konfirmo në Auth settings (referencë J6 pika O)
- [ ] **Vendim politikash:** menu publike + admin-only write; dokumento në migrimin e Fazës 3

### 7.2 Repository dhe proces

- [ ] **Rikthim ose risjellje SQL:** shto `supabase/migrations/` në Git me migrime të kontrolluara (J6 të rikuperuara ose skema e re për një restorant) — **ekzekutimi vetëm me miratim dhe në projektin tuaj**
- [ ] **Përditësim `AGENTS.md`** kur Faza 3 të fiksojë skemën e re

### 7.3 Opsionale (jo bllokuese për fillimin e Fazës 3)

- [ ] Lëviz `eslint` në `devDependencies`
- [ ] Trajto `npm audit` me plan të veçantë (jo `audit fix --force` pa review)

---

## 8. Hapat e rekomanduar (Faza 3)

1. **Konfirmo gjendjen cloud** (seksioni 7.1) dhe regjistro rezultatin (mund të shtohet addendum në këtë doc).
2. **Dizajno skemën** `restaurants` (1 rresht), `products` (lidhur, çmim i unifikuar), `profiles` (role), `orders` / `order_items`.
3. **Shkruaj migrime + RLS** në repo; ekzekuto në Supabase me review.
4. **Lidh aplikacionin:** menu nga Supabase në rrjedhën publike; heq gradualisht varësinë nga mock multi-restaurant (`docs/zhvillimi/PROJECT_AUDIT.md` P2–P3).

---

## Shtojcë A — Kontrollet e kryera në Fazën 2

| # | Kontroll | Rezultat |
|---|----------|----------|
| 1 | `npx.cmd tsc --noEmit` | Kalon |
| 2 | `npx.cmd expo lint` | Kalon |
| 3 | `npx.cmd expo-doctor` | 20/20 |
| 4 | `npx.cmd expo install --check` | Up to date |
| 5 | Inspektim `src/lib/supabase.ts` dhe thirrje Supabase në `src/` | Dokumentuar §4 |
| 6 | Inspektim SQL / J6 në repo | Asnjë `.sql`; J6 vetëm në Markdown |
| 7 | Verifikim Dashboard Supabase | **Nuk u krye** |

---

## Shtojcë B — Skedarë të prekur në Fazën 2

| Skedar | Veprim |
|--------|--------|
| `docs/zhvillimi/PHASE_2_BASELINE.md` | **Krijuar** |
| Kodi burimor, `package.json`, databaza, Git | **Pa ndryshime** |

---

## Shtojcë C — Ndryshime repo të zbatuara pas raportit (9 dhjetor 2026)

| Veprim | Skedarë |
|--------|---------|
| `eslint` / `eslint-config-expo` → `devDependencies` | `package.json` |
| Skript `npm run typecheck` | `package.json` |
| Përditësim statusi projekti | `AGENTS.md` |
| Folder Supabase + audit SQL (lexim) | `supabase/README.md`, `supabase/queries/kontrolli_databazes.sql` |

**Jo ekzekutuar nga agjenti (kërkon ju në Dashboard):** ekzekutimi i `supabase/queries/kontrolli_databazes.sql`, migrimet Faza 3, ndryshime RLS në cloud.

---

*Fund i dokumentit — Faza 2.*