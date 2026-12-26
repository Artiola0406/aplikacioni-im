# 🍽️ Porosia

<p align="center">
  <img src="assets/images/logo.png" width="125" alt="Porosia Logo" />
</p>

<h3 align="center">Porosit ushqimin. Ndiq porosinë. Shijo përvojën.</h3>

<p align="center">
  Aplikacion mobil për porositjen dhe dërgimin e ushqimit, i zhvilluar për të ofruar një mënyrë më të thjeshtë dhe moderne të porositjes nga restoranti.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo" />
  <img src="https://img.shields.io/badge/React%20Native-0.88.2-61DAFB?logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase" />
</p>

---

## ✨ Rreth projektit

**Porosia** është një aplikacion mobil që mundëson porositjen e ushqimit nga një restorant lokal në rajonin Skenderaj / Mitrovicë.

Qëllimi është të eliminojë nevojën për porosi përmes telefonit apo mesazheve, duke i mundësuar klientit të zgjedhë produktet, të kryejë porosinë dhe të përcjellë procesin deri në dorëzim.

Aplikacioni përfshin tri role kryesore: klientin, administratorin e restorantit dhe korrierin.

## 🚀 Veçoritë kryesore

### 👤 Klienti
- Shfletimi i menusë dhe ofertave pa regjistrim.
- Shtimi dhe menaxhimi i produkteve në shportë.
- Porositja për dërgesë ose marrje në lokal.
- Pagesa me para në dorë.
- Zgjedhja e adresës dhe lokacionit në hartë.
- Përcjellja e statusit të porosisë.
- Gjurmimi i lokacionit të korrierit gjatë dërgesës.
- Njoftime për ndryshimet e porosisë.

### 🛠️ Administratori
- Menaxhimi i porosive dhe statuseve.
- Shtimi, ndryshimi dhe fshirja e produkteve.
- Menaxhimi i kategorive dhe ofertave.
- Hapja dhe mbyllja e restorantit.
- Menaxhimi i llogarive të korrierëve.

### 🛵 Korrieri
- Shikimi i porosive të gatshme për dërgesë.
- Pranimi i porosive për transport.
- Përditësimi i statusit të dërgesës.
- Dërgimi i lokacionit GPS gjatë transportit.

---

## 🔄 Si funksionon?

1. **Porositja** – Klienti zgjedh produktet dhe krijon porosinë.
2. **Pranimi** – Restoranti pranon porosinë dhe fillon përgatitjen.
3. **Përgatitja** – Porosia përgatitet për dërgesë ose marrje në lokal.
4. **Dërgesa** – Korrieri e merr porosinë dhe fillon transportin.
5. **Dorëzimi** – Klienti e pranon porosinë dhe procesi përfundon.

Gjatë procesit, klienti mund ta përcjellë statusin e porosisë drejtpërdrejt në aplikacion.

---

## 🧩 Teknologjitë

| Teknologjia | Përdorimi |
|---|---|
| React Native | Zhvillimi i aplikacionit mobil |
| Expo SDK 58 | Mjedisi i zhvillimit dhe build |
| TypeScript | Tipizimi dhe organizimi i kodit |
| Expo Router | Navigimi ndërmjet faqeve |
| Supabase | Backend dhe autentifikimi |
| PostgreSQL | Ruajtja e të dhënave |
| MapLibre | Paraqitja e hartave |
| Geoapify | Shërbimet e lokacionit |
| Expo Notifications | Njoftimet |

---

## 🏗️ Arkitektura

Aplikacioni përdor një arkitekturë klient-server, ku aplikacioni mobil komunikon me Supabase përmes API-ve dhe funksioneve të dedikuara.

```mermaid
flowchart TD
    A["📱 Porosia Mobile App"]
    B["Supabase Backend"]
    C["PostgreSQL Database"]
    D["Authentication & Realtime"]
    E["Maps & GPS"]
    F["Push Notifications"]

    A --> B
    B --> C
    B --> D
    A --> E
    B --> F
```

Siguria mbështetet në autentifikim, role të përdoruesve, politika RLS dhe funksione server-side për operacionet kryesore.

---

## 📲 Shkarko aplikacionin (Android)

- **APK:** [Porosia v1.0.0-beta.1](https://github.com/Artiola0406/aplikacioni-im/releases/download/v1.0.0-beta.1/porosia-v1.0.0-beta.1.apk)
- **Politika e privatësisë:** [hape në shfletues](https://artiola0406.github.io/aplikacioni-im/privatesia.html)
- **Provat në telefon:** [docs/testuesit.md](docs/testuesit.md)

Hape linkun e APK-së në një telefon Android dhe lejo instalimin nga burime të panjohura.

---

## ⚙️ Instalimi dhe ekzekutimi

### Kërkesat
- Node.js dhe npm
- Llogari në Supabase
- Expo Go ose development build

### 1. Klonimi i projektit

```bash
git clone https://github.com/Artiola0406/aplikacioni-im.git
cd aplikacioni-im
npm install
```

### 2. Konfigurimi i variablave

Krijo skedarin `.env.local` në direktorinë kryesore:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_KEY=your_publishable_key
EXPO_PUBLIC_GEOAPIFY_API_KEY=your_geoapify_key
```

### 3. Nisja e aplikacionit

```bash
npx expo start
```

Skano kodin QR për ta hapur aplikacionin përmes Expo Go.

---

## 👥 Ekipi i projektit

<p align="center">
  <strong>Artiola Qollaku</strong>
  &nbsp; · &nbsp;
  <strong>Enis Hetemi</strong>
</p>

---

<p align="center">
  <img src="assets/images/logo.png" width="65" alt="Porosia" />
</p>

<h3 align="center">Porosia – Një mënyrë më e thjeshtë për të porositur.</h3>

<p align="center">
  Projekt akademik për lëndën <b>Zhvillimi i Aplikacioneve Mobile</b><br/>
  Universiteti “Isa Boletini” – Mitrovicë
</p>

<p align="center">
  <a href="https://github.com/Artiola0406/aplikacioni-im">GitHub Repository</a>
</p>
