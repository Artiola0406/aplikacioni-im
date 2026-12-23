# Pastrimi i depozitës — degë `artiola/pastrimi` (23 dhjetor 2026)

Kjo dosje dokumenton pastrimin e kodit, rrugëve legacy, dokumentacionit dhe varësive të papërdorura. Sjellja e aplikacionit për rrjedhat aktive **nuk** u ndryshua me qëllim.

## Bazë fillestare (para çdo fshirjeje)

| Kontroll | Rezultati |
|----------|-----------|
| `npm run typecheck` | Kaloi |
| `npm run lint` | Kaloi |
| `npx expo-doctor` | 19/20 — 5 patch mismatch (përfshi `@expo/ui`) |

---

## E fshirë në fazën e parë (CERTAIN)

Shiko historikun e commit-it; përmbledhje: skript `reset-project`, mock data, komponentë/hooks template Expo, asete demo, kod i vdekur në `types.ts`.

---

## E fshirë / ndryshuar pas miratimit (23 dhjetor, raundi 2)

### Rrugë legacy (#1, #2, #3) — me verifikim

| Veprim | Provë para fshirjes |
|--------|---------------------|
| Fshirë `src/app/meny-supabase.tsx` | Vetëm `<Redirect href="/(tabs)/home" />`; asnjë `router.push` në `src/` |
| Fshirë `src/app/restaurant/[id].tsx` | E njëjta |
| Fshirë `src/app/order/[id].tsx` | Vetëm redirect klient → `/(tabs)/orders/:id` |
| Hequr `Stack.Screen` për të tre në `src/app/_layout.tsx` | — |
| **Njoftime / push** | `zgjidhRrugenNgaNjoftimi` përdor vetëm `/(admin)/order/`, `/(courier)/order/`, `/(tabs)/orders/`, `gjurmo` — jo `/meny-supabase`, `/restaurant/`, `/order/` në rrënjë |
| **send-push** | Payload `orderId` + `type`; pa URL hardcoded në SQL/trigger (grep `order/` në `supabase/` → 0) |
| **Checkout** | `router.replace(\`/(tabs)/orders/${orderId}\`)` — tashmë rrugë e saktë |
| **Admin / korrier** | `/(admin)/order/[id]`, `/(courier)/order/[id]` — **nuk u prek** |
| **Pas-login redirect** | `resolvePostAuthHref`: `/order/:id` legacy → `/(tabs)/orders/:id` (në vend të skedarit të fshirë) |

**Universitet:** Detyra J6 mbetet në [`docs/projekti/DOKUMENTIM-J6.md`](projekti/DOKUMENTIM-J6.md) (mbajtur). Ajo përmend ende `meny-supabase` si historik — **nuk** është burim i kodit; rregullat aktive janë në `AGENTS.md`.

### Dokumentacion zhvillimi (#4)

| Fshirë | Shënim |
|--------|--------|
| `docs/zhvillimi/PROJECT_AUDIT.md` | Audit i vjetër; përmbante planin fazor, jo deliverable zyrtar J6 |
| `docs/zhvillimi/PHASE_2_BASELINE.md` | Bazë historike |
| `docs/zhvillimi/PHASE_3_IMPLEMENTATION.md` | Implementim fazor |
| `docs/zhvillimi/PHASE_4_IMPLEMENTATION.md` | Implementim fazor |

Lidhjet e thyera u përditësuan në [`supabase/README.md`](../supabase/README.md) → tani `docs/projekti/`.

### Varësi (#9)

| Veprim | Rezultati |
|--------|-----------|
| `npm uninstall @expo/ui` | Asnjë import në `src/` më parë; **typecheck, lint, export kaluan** — paketa mbetet hequr |

### Ndryshime të vogla

| # | Veprim |
|---|--------|
| 12 | `.cursor/` shtuar në `.gitignore` |
| 13 | Hequr seksioni screenshot nga `README.md` (figura mungonte) |
| AGENTS §13 | Hequr rreshti për `ORDER_STATUS_LABELS` (u hoq nga `types.ts` në fazën 1) |

---

## Ende në listë / task të veçanta

| # | Status |
|---|--------|
| 5–8 | **Mbajtur** (`docs/projekti/`, `HARTA.md`, GitHub Pages, `skica.jpg`) |
| 10–11 | **Mbajtur** (`console.warn`; `GjendjaBosh` / `GjendjaGabim`) |
| 14 | Patch mismatch Expo (4 paketa) — task i veçantë |

### Probleme reale (pa rregullim në këtë task)

- Politika e privatësisë — lidhja nuk hapet (`AGENTS.md` §13).
- RLS — admin UPDATE direkt në `orders`.
- `couriers-admin.ts` — duhet `list_couriers()`.
- `set_user_role` — nënshkrime të dyfishta në SQL.

---

## Verifikim i fundit (pas raundit 2)

| Kontroll | Rezultati |
|----------|-----------|
| `npm run typecheck` | Kaloi |
| `npm run lint` | Kaloi |
| `npx expo-doctor` | 19/20 — **4** patch mismatch (pa `@expo/ui`) |
| `npx expo export --platform android` | Kaloi — **1532** module, pa gabime bundle |

---

## Si të testosh në telefon

### Klienti
- [ ] Hyr / regjistrim / dil
- [ ] Menyja, ofertat, detaj produkti
- [ ] Shporta, checkout (dërgesë me hartë + pickup)
- [ ] Pas checkout → detaj porosie në `/(tabs)/orders/[id]`
- [ ] Anulim në `pending`, gjurmim `on_the_way`, njoftimet, profil, harrova-fjalekalimin

### Administratori / korrieri
- [ ] Detaj porosie nga lista (`/(admin)/order/...` / `/(courier)/order/...`)
- [ ] Njoftim → navigim te porosia e duhur

### Opsionale (mund të mos punojnë më — pritshëm)
- [ ] Deep link i vjetër `/meny-supabase`, `/restaurant/1` — rruget janë hequr
- [ ] `/order/<uuid>` në browser — pa skedar redirect; pas login me `redirect=/order/<uuid>` duhet të shkojë te `/(tabs)/orders/<uuid>` përmes `auth-routes`