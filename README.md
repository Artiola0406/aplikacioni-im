# 🍽️ Porosia

<p align="center">
  <img src="assets/images/logo.png" width="125" alt="Logo e Porosia" />
</p>

<h3 align="center">📲 <a href="https://github.com/Artiola0406/aplikacioni-im/releases/download/v1.0.0-beta.4/porosia-v1.0.0-beta.4.apk">Shkarko APK-në për Android (v1.0.0-beta.4)</a></h3>

<p align="center">
  Hape linkun në një telefon Android, shkarko skedarin dhe lejo instalimin nga burime të panjohura.<br/>
  <a href="https://github.com/Artiola0406/aplikacioni-im/releases/tag/v1.0.0-beta.4">Shënimet e versionit</a> ·
  <a href="https://artiola0406.github.io/aplikacioni-im/privatesia.html">Politika e privatësisë</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript" alt="TypeScript 6.0" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase" alt="Supabase" />
  <a href="https://github.com/Artiola0406/aplikacioni-im/actions/workflows/ci.yml"><img src="https://github.com/Artiola0406/aplikacioni-im/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
</p>

> **Gjendja më 30 dhjetor 2026.** APK-ja `beta.4` është ndërtuar nga commit `2a2b778` dhe është provuar në telefon nga ekipi (shih [E re në beta.4](#-e-re-në-beta4)). Aplikacioni nuk është publikuar në Google Play.

## 📑 Përmbajtja

[Rreth projektit](#-rreth-projektit) · [Pamjet](#-rrjedha-kryesore-dhe-pamjet) · [Çfarë funksionon](#-çfarë-funksionon) · [Rolet](#-rolet) · [Gjendjet](#-kur-diçka-nuk-funksionon) · [Testimet](#-testimet) · [Teknologjitë](#-teknologjitë) · [Arkitektura](#️-arkitektura) · [Instalimi](#️-instalimi-dhe-konfigurimi) · [Kufizimet](#️-kufizimet-e-njohura) · [Ekipi](#-ekipi)

---

## ✨ Rreth projektit

**Porosia** është aplikacion mobil për porositjen e ushqimit nga **një** restorant lokal (Skenderaj / Mitrovicë). Klienti shfleton menynë, porosit me dërgesë ose marrje në lokal, paguan me para në dorë dhe e ndjek porosinë. Restoranti menaxhon produktet, porositë dhe korrierët, ndërsa korrieri i dorëzon porositë.

Emri, adresa, telefoni dhe orari i restorantit në konfigurim janë të përkohshëm. Aplikacioni ende nuk përdoret nga një restorant i vërtetë.

---

## 📸 Rrjedha kryesore dhe pamjet

> **Këto janë ilustrime, jo pamje ekrani.** Janë vizatuar sipas stilit të aplikacionit, me të dhëna shembull, dhe mund të ndryshojnë nga aplikacioni i vërtetë.

| Menyja | Produkti | Shporta |
|:---:|:---:|:---:|
| <img src="docs/ilustrime/1-menyja.png" width="250" alt="Ilustrim: Menyja" /> | <img src="docs/ilustrime/2-produkti.png" width="250" alt="Ilustrim: Produkti" /> | <img src="docs/ilustrime/3-shporta.png" width="250" alt="Ilustrim: Shporta" /> |

| Checkout | Ndjekja e porosisë | Porositë e adminit |
|:---:|:---:|:---:|
| <img src="docs/ilustrime/4-checkout.png" width="250" alt="Ilustrim: Checkout" /> | <img src="docs/ilustrime/5-ndjekja.png" width="250" alt="Ilustrim: Ndjekja e porosisë" /> | <img src="docs/ilustrime/6-admini.png" width="250" alt="Ilustrim: Porositë e adminit" /> |

| Hapi | Çfarë sheh përdoruesi |
|---|---|
| 1. Hapja | Menyja hapet pa llogari |
| 2. Menyja | Kategoritë, kërkimi, baneri i ofertave, statusi i restorantit |
| 3. Produkti | Foto, çmimi ose oferta, sasia dhe shënimi |
| 4. Shporta | Sasitë, totali dhe minimumi 5.00 € (për të shtuar kërkohet hyrja) |
| 5. Checkout | Dërgesë ose marrje, adresa, kontakti, pagesa me para në dorë |
| 6. Konfirmimi | Porosia krijohet me statusin «Në pritje» |
| 7. Ndjekja | Ecuria e statusit, njoftimet dhe korrieri në hartë |

```mermaid
flowchart LR
    A["Në pritje"] --> B["Në përgatitje"] --> C["Gati"]
    C -->|Dërgesë| D["Në rrugë"] --> E["E dorëzuar"]
    C -->|Marrje në lokal| F["E marrë"]
    A --> X["E anuluar"]
```

---

## ✅ Çfarë funksionon

«Funksionon» do të thotë që veçoria është në kod. Cilat janë provuar në telefon, shihet te [Testimet](#-testimet).

### Llogaria dhe hyrja
- Regjistrim me email dhe fjalëkalim, me telefon të detyrueshëm të Kosovës (043, 044, 045, 048, 049).
- Hyrje, dalje dhe ridrejtim sipas rolit.
- Rikuperim i fjalëkalimit me kod të dërguar në email.
- Profili (emri, telefoni), politika e privatësisë dhe fshirja e llogarisë.

### Menyja dhe porositja
- Menyja dhe ofertat shihen pa u kyçur.
- Kërkim, kategori, faqe produkti me sasi (1–20) dhe shënim.
- Baner ofertash që ndërrohet çdo 3 sekonda.
- Shportë e ruajtur në telefon.
- Dërgesë ose marrje në lokal; dërgesa falas; pagesa vetëm me para në dorë.
- Restoranti i mbyllur nuk pranon porosi.
- Çmimet dhe totali rillogariten në server; çelësi i tentativës mbron nga porosia e dyfishtë.

### Adresat dhe harta
- Zgjedhja e pikës në hartë, kërkim adrese dhe lokacioni aktual, brenda Kosovës.
- Dërgesë edhe vetëm me adresë të shkruar, pa pikë në hartë dhe pa leje lokacioni.
- Ruajtja e adresës së dërgesës te profili.

### Ndjekja e porosisë
- Lista (me «Shfaq më shumë»), detajet dhe ecuria e statusit.
- Anulim vetëm kur porosia është «Në pritje».
- Korrieri në hartë me kohë të përafërt, gjatë statusit «Në rrugë».

### Njoftimet
- Lista brenda aplikacionit me numërues te zilja dhe njoftim i shkurtër në ekran.
- Push në APK-në Android, edhe me aplikacionin të mbyllur. Në Expo Go push-i nga serveri nuk punon.

### Pamja
- Tema e çelët dhe e errët sipas telefonit, dhe respektimi i cilësimit «Zvogëlo lëvizjen».

### Siguria
- Rrugët e adminit dhe korrierit mbrohen në aplikacion **dhe** në databazë.
- RLS në të gjitha tabelat; porositë dhe statusi i tyre ndryshohen vetëm përmes funksioneve RPC.
- Telefoni, adresa dhe lokacioni i klientit i shihen korrierit vetëm pasi e merr porosinë.
- Lokacioni i korrierit i shihet klientit vetëm gjatë dërgesës dhe fshihet kur porosia përfundon.
- Deri në 3 porosi «Në pritje» për klient.
- Në aplikacion përdoret vetëm çelësi publik (publishable) i Supabase.

---

## 👥 Rolet

| Roli | Në databazë | Çfarë bën |
|---|---|---|
| 👤 Klienti | `customer` | Shfleton, porosit, zgjedh dërgesë ose marrje, ndjek dhe anulon porosinë, menaxhon profilin |
| 🛠️ Administratori | `restaurant_admin` | Paneli, hapja/mbyllja, produktet, porositë, korrierët, të dhënat e restorantit |
| 🛵 Korrieri | `driver` | Merr porosi të lira, i dorëzon dhe ndan lokacionin |

**Administratori**
- Shton, ndryshon dhe fshin produkte; vendos kategori, oferta, foto dhe disponueshmëri.
- E çon porosinë: «Në pritje» → «Në përgatitje» → «Gati»; për marrje në lokal e shënon «E marrë».
- Anulon porosi para nisjes dhe e liron porosinë nga korrieri.
- Shton korrierë me email (llogari ekzistuese), ndryshon të dhënat e tyre dhe ua heq rolin.

**Korrieri**
- Porositë nuk i caktohen: korrieri i **merr vetë** nga lista e porosive të gatshme.
- Shënon «Në rrugë» dhe «E dorëzuar», telefonon klientin dhe e hap adresën në Google Maps.
- Lokacioni dërgohet me leje dhe vetëm me aplikacionin të hapur.

---

## 🧯 Kur diçka nuk funksionon

| Gjendja | Si reagon aplikacioni |
|---|---|
| **Po ngarkohet** | Menyja shfaq skelet; ekranet e tjera tregues ngarkimi me tekst. Butoni gjatë veprimit rrotullohet dhe bllokohet |
| **Bosh** | Mesazh sipas rastit: «Shporta është bosh», «Ende nuk ke porosi», «Menyja është bosh», «Sot s'ka oferta», «S'ka porosi për momentin» |
| **Gabim ngarkimi** | Mesazh në shqip me «Provo përsëri»; të dhënat e fundit mbeten në ekran ku ka |
| **Veprim i dështuar** | Dritare ose banner me shkakun; asnjë tekst teknik për përdoruesin |
| **Pa internet** | Njoftimi «Nuk ka internet»; veprimet që kërkojnë rrjet çaktivizohen |
| **Hapje pa internet** | Menyja, ofertat, produkti, shporta dhe profili (vetëm lexim) hapen nga kopja e ruajtur, pas së paku një hapjeje me internet |
| **Leja e lokacionit e refuzuar** | Klienti mund të shkruajë adresën; korrieri paralajmërohet se klienti nuk e sheh në hartë dhe dërgesa vazhdon |
| **Fusha bosh ose të gabuara** | Mesazh gabimi te formulari; porosia ose llogaria nuk krijohet |
| **Gabim i papritur** | Ekran me «Provo përsëri» në vend të mbylljes |

---

## 🧪 Testimet

### Përdoruesit jashtë ekipit: 14

11 klientë (User 1–4, 6, 8–13) dhe 3 korrierë (User 5, 7, 14), të gjithë me APK në telefona Samsung. Ditari i plotë: [docs/testuesit.md](docs/testuesit.md) · udhëzuesi: [docs/udhezuesi-i-testuesve.md](docs/udhezuesi-i-testuesve.md).



### Provat e ekipit në telefon

| Data | Versioni | Rezultati |
|---|---|---|
| 24 dhj. | `beta.1` | Push, ndërrimi i llogarisë dhe porosia e plotë kaluan |
| 26 dhj. | `beta.2` | Porosia e plotë dhe lokacioni kaluan |
| 29 dhj. | APK nga `3b4e6c5` | Pa internet (aplikacioni hapur), leja e refuzuar dhe fushat e gabuara kaluan; **rihapja pa internet dështoi** dhe u rregullua më pas |
| 29 dhj. | `beta.3` | 9 prova: 7 kaluan, 1 kaloi me vërejtje (ikona pa internet), 1 me gabim (harta e korrierit) |
| 30 dhj. | `beta.4` | Sipas ekipit, të gjitha funksionojnë, përfshirë butonat pa internet dhe hartën e korrierit pa leje lokacioni |

### Testet automatike

```bash
npm run typecheck
npm run lint
npm test
```

166 teste në 14 skedarë (29 dhjetor). CI (`.github/workflows/ci.yml`) i ekzekuton të tria në çdo push dhe pull request drejt `master`. Testi i integrimit (`scripts/test-porosi-integration.mjs`) krijon porosi reale me llogari prove dhe nuk hyn në CI.

---

## 🆕 E re në beta.4

- Butonat që kërkojnë rrjet bllokohen pa internet, te klienti, administratori dhe korrieri.
- Hyrja, regjistrimi dhe rikuperimi tregojnë «Nuk ka internet».
- Ikonë më e qartë dhe titulli «Nuk ka internet».
- Leximet provohen edhe një herë (2 × 6 sekonda), që hapja e parë të mos japë gabim të rremë.
- Dritare me stilin e aplikacionit për anulimin e porosisë nga klienti.

Ekipi i provoi në telefon më 30 dhjetor dhe të gjitha funksionojnë.

---

## 🧩 Teknologjitë

| Teknologjia | Versioni | Përdorimi |
|---|---|---|
| React Native / React | 0.88.2 / 19.3 | Aplikacioni mobil, me React Compiler |
| Expo | SDK 58 (58.1.5) | Mjedisi dhe build-et (EAS) |
| TypeScript | 6.0 | Tipizimi |
| Expo Router | 58.1 | Navigimi me rrugë të tipizuara |
| Supabase (`supabase-js`) | 2.x | Auth, PostgreSQL, RLS, RPC, Realtime, Edge Function |
| MapLibre GL JS | 4.7.1 | Harta brenda `react-native-webview` |
| Geoapify | API | Pllakat, kërkimi i adresave, adresa nga pika |
| expo-location | 58.0 | Lokacioni, vetëm në plan të parë |
| expo-notifications | 58.1 | Njoftimet push dhe lokale |
| AsyncStorage | 2.2 | Sesioni, shporta dhe kopjet për pa internet |
| NetInfo dhe expo-network | 12.0 / 58.0 | Gjendja e rrjetit |
| expo-image, Reanimated | 58.0 / 4.7 | Fotot dhe animacionet |
| Jest (`jest-expo`), ESLint | 30 / 9 | Testet dhe kontrolli i kodit |

---

## 🏗️ Arkitektura

```mermaid
flowchart TD
    A["📱 Aplikacioni (Expo / React Native)"]
    B["Supabase Auth"]
    C["PostgreSQL me RLS dhe RPC"]
    D["Realtime"]
    E["Edge Function send-push"]
    F["Expo Push"]
    G["WebView: MapLibre + Geoapify"]
    H["AsyncStorage"]

    A --> B
    A -->|lexime dhe RPC| C
    C --> D -->|ndryshimet| A
    C -->|webhook| E --> F --> A
    A --> G
    A --> H
```

- Ekranet (`src/app`) thërrasin funksionet e domenit (`src/lib`), që flasin me Supabase.
- Realtime ka kontroll periodik si rezervë.
- Kërkesat kanë afat: shkrimet 9 sekonda, leximet dy përpjekje nga 6 sekonda.

### Struktura

| Dosja | Përmbajtja |
|---|---|
| `src/app/` | Ekranet dhe rrugët: klient, admin, korrier, auth, checkout |
| `src/components/`, `src/hooks/`, `src/context/`, `src/auth/` | UI, hooks, kontekste, hyrja |
| `src/lib/` | Logjika e domenit dhe thirrjet Supabase |
| `src/config/`, `src/theme/`, `src/types/` | Konfigurimi, tema, tipet |
| `supabase/` | Migrimet SQL, seed-i, Edge Functions |
| `assets/`, `docs/` | Imazhet, materialet e dyqanit, dokumentimi |

Alias i importeve: `@/*` → `src/*`.

---

## ⚙️ Instalimi dhe konfigurimi

### Kërkesat
- Node.js (CI përdor 24) dhe npm
- Projekt Supabase
- Çelës Geoapify
- Expo Go (SDK 58) ose build nga EAS

### 1. Klonimi

```bash
git clone https://github.com/Artiola0406/aplikacioni-im.git
cd aplikacioni-im
npm install
```

### 2. Variablat e mjedisit

Kopjo `.env.example` si `.env.local` dhe plotëso vlerat. Mos e bëj commit.

```env
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_KEY=
EXPO_PUBLIC_GEOAPIFY_API_KEY=
```

Përdor vetëm çelësin publishable / anon, kurrë `service_role`.

### 3. Supabase

Për një databazë **të re**, ekzekuto migrimet 1–33 dhe seed-in sipas rendit te [supabase/README.md](supabase/README.md). Mos i riekzekuto në një databazë ekzistuese. Njoftimet push kërkojnë edhe Edge Function `send-push`, webhook-un dhe sekretin e tyre në Dashboard.

### 4. Nisja

```bash
npm start
```

Skano kodin QR me Expo Go.

### 5. APK

```bash
npx eas-cli@latest build --platform android --profile preview
```

Variablat për build vendosen me `eas env`.

---


## 👩‍💻 Ekipi

<p align="center">
  <strong>Artiola Qollaku</strong> &nbsp;·&nbsp; <strong>Enis Hetemi</strong>
</p>

---

<p align="center">
  <img src="assets/images/logo.png" width="65" alt="Porosia" />
</p>

<h3 align="center">Porosia – Porosit ushqimin. Ndiq porosinë.</h3>

<p align="center">
  Projekt akademik për lëndën <b>Zhvillimi i Aplikacioneve Mobile</b><br/>
  Universiteti “Isa Boletini” – Mitrovicë
</p>
