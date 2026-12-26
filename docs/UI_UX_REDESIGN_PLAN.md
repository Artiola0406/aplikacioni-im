# Porosia — Plani i modernizimit UI/UX

Data: 26 dhjetor 2026 · Dega: `artiola/e5-perfundimi` · Versioni 2 (pas shqyrtimit të parë) · Statusi: **në pritje të miratimit përfundimtar. Asnjë kod i aplikacionit nuk është ndryshuar.**

## 0. Si t'i lexosh pamjet

- **BEFORE**: pamje reale. Shumica janë nga iPhone me Expo Go (tema e errët). `03-produkti` është nga versioni web. Butoni blu me rrotë dhëmbëzore është i Expo Go, jo i aplikacionit. Emri, telefoni, adresa dhe emaili personal janë mbuluar, sepse `docs/` publikohet me GitHub Pages.
- **AFTER**: maketa (jo aplikacion i implementuar), me ikonat Ionicons dhe fotot reale të projektit. Emrat, numrat dhe porositë janë shembuj. Harta është ilustruese.
- Shumica e AFTER janë në temë të çelët, ndërsa BEFORE në të errët. Tema e errët e propozuar shihet te `after/01b-menuja-dark.png`.
- **Pa pamje BEFORE**: paneli dhe lista e porosive të adminit, detaji i porosisë (admin, korrier), gjurmimi në hartë, zgjedhja e lokacionit, njoftimet, forma e produktit. Për to analiza mbështetet te kodi.

## 1. Analiza e gjendjes aktuale

**Stack:** Expo SDK 58, React Native 0.88, Expo Router, Supabase, Reanimated (i instaluar), `@expo/vector-icons`.

**Çfarë është e mirë dhe ruhet**
- Ngjyrat vijnë nga `src/theme`, me temë të çelët dhe të errët.
- Komponentë të përbashkët: `Button`, `Card`, `Input`, `Badge`, `Banner`, `EmptyState`, `ErrorState`, `LoadingState`.
- Gjendjet e ngarkimit, bosh, gabim dhe pa internet ekzistojnë.
- Fotot e produkteve janë cilësore. Menyja ka kërkim, kategori dhe skeleton.
- Siguria e rolit është te `_layout.tsx` dhe në bazë. Checkout ka `idempotency_key`.

**Komponentët e përbashkët dhe përdorimi**
- `Button`, `Card`, `Input`: pothuajse çdo ekran. Ndryshimi i tyre prek gjithë aplikacionin.
- `AppCompactHeader` përmes `useCompactChrome`: të tri grupet e skedave (klient, admin, korrier).
- `ProductCard`: vetëm menyja. `FotoProdukti` / `ProductImage`: menyja, ofertat, shporta, detaji, admini.
- `OrderStatusStepper`: detajet e porosisë (klient, korrier).

## 2. Problemet e gjetura

| # | Problemi | Ku | Dëshmia | Ashpërsia |
|---|---|---|---|---|
| P1 | Toast-i i statusit del jashtë ekranit në të djathtë: `toastWrap` nuk ka `position: 'absolute'` | `OrderStatusToastProvider.tsx` | `before/08e`, kodi | E lartë (bug) |
| P2 | Çmimi shkruhet në dy forma: `€11.00` dhe `11.00 €` | porositë, korrieri, admini | `before/08c` kundrejt `04` | E mesme |
| P3 | Dërgesa: "Falas" në shportë, `0.00 €` në checkout, `€0.00` te detajet | 3 ekrane | `before/04`, `05b`, `08c` | E mesme |
| P4 | Bardhë mbi `#F2600C` ka kontrast 3.25:1, nën 4.5:1 për tekst normal. Tekst portokalli mbi sfond të çelët është edhe më i dobët | butonat, linqet, çmimet | llogaritje WCAG | E lartë |
| P5 | Logoja ka sfond katror të çelët | koka | `before/01` | E ulët |
| P6 | Koka e dyfishtë ha hapësirë (marka + titulli i ekranit) | detajet e porosisë | `before/08c` | E mesme |
| P7 | Menyja: përshkrim me lartësi fikse, `+` shumë i madh, nuk tregon se sa ke shtuar | menyja | `before/01` | E mesme |
| P8 | Pas shtimit, `Alert` të kthen te menyja | detaji i produktit | kodi | E mesme |
| P9 | Çmimi gjendet poshtë përbërësve; sasia fshihet poshtë butonit | detaji | `before/03` | E mesme |
| P10 | Shporta: kutia "Shënim" dominon; totali përsëritet | shporta | `before/04` | E ulët |
| P11 | Checkout: fusha vetëm me placeholder (pas plotësimit s'dihet çka janë), "Pagesa" para të dhënave, buton dhe inpute jashtë sistemit | checkout | `before/05`, `05b` | E lartë |
| P12 | Profili është formë e gjatë me 6 blloqe; "Ruaj" i çaktivizuar duket i prishur | profili | `before/07`, `07b`, `07c` | E mesme |
| P13 | Klientit i shfaqen vlera provizore: `+383 4X XXX XXX`, `[Adresa]` | profili | `before/07b` | E lartë (përmbajtje; i plotëson pronari) |
| P14 | Kartela e përshëndetjes zë rreth një të tretën e ekranit | korrieri | `before/09` | E mesme |
| P15 | "Dil" i kuq i plotë te korrieri/admini, neutral te klienti | profilet | `before/09c`, `10f`, `07c` | E ulët |
| P16 | Një produkt për ekran; "Fshi" i kuq gjithmonë i dukshëm | admin, produktet | `before/10c` | E lartë |
| P17 | Korrierët: emaili dy herë, "—" për telefonin, buton në dy rreshta, forma poshtë listës | admin | `before/10d`, `10e` | E mesme |
| P18 | Një produkt i menysë ka përshkrimin ".." | të dhëna | `before/01` | Përmbajtje (admini) |
| P19 | Prekje nën 44 px (kthimi në checkout 40 px, skedat e brendshme) dhe skeda/chip pa `accessibilityState.selected` | disa | kodi | E mesme |
| P20 | Kodi i stileve përsëritet: skeda të brendshme (admin, korrier), stepper sasie (shporta, detaji), rreshta totalesh (4 vende) | disa | kodi | E mesme |

**Mospërputhje me dokumentet:** `CLAUDE.md` thotë se s'ka unit teste, por ka `src/lib/__tests__/` dhe `src/context/__tests__/` me `npm test`. Versioni web rrëzohet te `expo-notifications` (`getLastNotificationResponse`); web s'është platformë e synuar, prandaj nuk është pjesë e planit.

## 3. Drejtimi i ri vizual: "Ngrohtë dhe qartë"

Ushqimi në qendër, sfond i ngrohtë, tekst i errët me kontrast, portokallja vetëm për veprim dhe zgjedhje. Një veprim kryesor për ekran, i fiksuar poshtë. Tekst i madh dhe etiketa gjithmonë të dukshme, që ta përdorin edhe të moshuarit. Identiteti i Porosisë (logo, portokallia, kuqja) ruhet.

## 4. Sistemi i dizajnit

### Ngjyrat

| Token | E çelët | E errët | Përdorimi |
|---|---|---|---|
| `primary` (marka) | `#F2600C` | `#F2600C` | logo, ikona, dekor |
| `primaryStrong` (i ri) | `#C2470A` | `#FF8A45` | butona me tekst, tekst portokalli |
| `onPrimaryStrong` (i ri) | `#FFFFFF` | `#1F1006` | tekst mbi buton |
| `accent` / `error` | `#C6281C` | `#FF766B` | gabim, anulim, zbritje |
| `background` | `#FBF7F2` | `#15110E` | sfondi |
| `surface` | `#FFFFFF` | `#221C17` | kartelat |
| `surfaceMuted` | `#F4EDE4` | `#2E261F` | segmente, stepper |
| `primarySurface` | `#FFF3EA` | `#3A2415` | theksim i butë |
| `text` / `textSecondary` | `#1F1712` / `#6B5E54` | `#FBF3EA` / `#BFAE9F` | tekst |
| `border` | `#ECE3D8` | `#3A3028` | vija |
| `success` / `warning` | `#177241` / `#8F5000` | `#6FD394` / `#F2BC57` | statuse |

**E miratuar:** butonat kryesorë janë `#C2470A` me tekst të bardhë (kontrast 5.00:1); `#F2600C` mbetet ngjyra identifikuese e markës (logo, ikona, dekor, ilustrime) dhe nuk mban tekst të bardhë. Në temë të errët butoni është `#FF8A45` me tekst të errët `#1F1006` (7.91:1), sepse `#C2470A` dallohet dobët në sfond të errët. Në fazën 1 përditësohet edhe rreshti i ngjyrës te `AGENTS.md`.

### Tipografia (fonti i sistemit, pa varësi të re)

| Stili | Madhësia / rreshti | Pesha |
|---|---|---|
| display | 32 / 38 | 800 |
| title | 28 / 34 | 800 |
| headline | 19 / 24 | 800 |
| body / bodyStrong | 16 / 22 | 400 / 700 |
| small | 14 / 20 | 400 |
| caption | 12 / 16 | 600 |

### Hapësira, rrezet, hijet

- Hapësira: ekzistueset 4, 8, 16, 24, 32. Anët e ekranit 16, mes kartelave 12.
- Rrezet: 12 (chip, stepper), 16 (buton, input), 20 (kartelë), 24–28 (fletë e poshtme), 999 (pill).
- Hija: vetëm dy nivele ekzistuese (`small`, `medium`), më të buta; në temë të errët ndarja bëhet me ngjyrë sipërfaqeje.

### Komponentët

| Komponenti | Variantet |
|---|---|
| `Button` (ekziston) | primary, secondary, ghost, danger, outlineDanger; madhësi `md` 54 dhe `sm` 44 |
| `Input` (ekziston) | etiketë brenda fushës, ikonë, gabim poshtë, multiline |
| `Card` (ekziston) | e rrafshët me hije të butë; variant i tonuar (sukses, theks) |
| `Chip`, `SegmentedControl`, `QuantityStepper`, `ScreenHeader`, `ListRow`, `StickyBar`, `PriceRows`, `Skeleton`, `ProgressSteps` | të rinj, te `src/components/ui/`, zëvendësojnë kodin e përsëritur |

**Ikonat:** vetëm Ionicons; `-outline` për joaktive, e mbushur për aktive. Pa emoji.
**Navigimi:** të njëjtat skeda dhe rrugë. Skeda aktive me "pill" të butë; kokat e brendshme me një titull dhe kthim 44 px.
**Animacionet:** 150–250 ms; shkallëzim 0.98 në prekje, rrëshqitje e shiritit të shportës, pulsim i skeleton-it. Vetëm me Reanimated/Animated ekzistues, dhe fiken kur sistemi kërkon "Reduce Motion".

## 5. BEFORE / AFTER

### 5.1 Menyja
| BEFORE | AFTER | AFTER (errët) |
|---|---|---|
| <img src="ui-ux-redesign/before/01-menuja.png" width="240"> | <img src="ui-ux-redesign/after/01-menuja.png" width="240"> | <img src="ui-ux-redesign/after/01b-menuja-dark.png" width="240"> |

**Ndryshon:** statusi hapur/mbyllur në kokë; baner oferte; rresht me rregullat (dërgesa falas, minimumi, para në dorë); kartela pa përshkrim; `+` bëhet stepper pasi shtohet; shirit "Shiko shportën". **Pse:** vendim më i shpejtë, më shumë produkte në ekran, gjendja e shportës gjithmonë e dukshme.

### 5.2 Ofertat
| BEFORE | AFTER |
|---|---|
| <img src="ui-ux-redesign/before/02-ofertat.png" width="240"> | <img src="ui-ux-redesign/after/02-ofertat.png" width="240"> |

**Ndryshon:** foto me gjerësi të plotë dhe më e ulët, kursimi në euro, përshkrim i shkurtër, `+` kompakt. **Pse:** shihen 2–3 oferta në vend të një.

### 5.3 Detaji i produktit
| BEFORE | AFTER |
|---|---|
| <img src="ui-ux-redesign/before/03-produkti.png" width="240"> | <img src="ui-ux-redesign/after/03-produkti.png" width="240"> |

**Ndryshon:** foto deri në skaj; çmimi nën emër; përbërësit si chip-a; sasia dhe "Shto" në një shirit. **Pse:** informata kryesore dhe veprimi shihen pa lëvizur.

### 5.4 Shporta
| BEFORE | BEFORE (bosh) | AFTER |
|---|---|---|
| <img src="ui-ux-redesign/before/04-shporta.png" width="240"> | <img src="ui-ux-redesign/before/04a-shporta-bosh.png" width="240"> | <img src="ui-ux-redesign/after/04-shporta.png" width="240"> |

**Ndryshon:** rreshta kompaktë, shënimi si lidhje, treguesi i minimumit, një buton me totalin. **Pse:** më pak përsëritje, qartë se çka mungon.

### 5.5 Checkout
| BEFORE | BEFORE (plotësuar) | AFTER |
|---|---|---|
| <img src="ui-ux-redesign/before/05-checkout.png" width="240"> | <img src="ui-ux-redesign/before/05b-checkout-plotesuar.png" width="240"> | <img src="ui-ux-redesign/after/05-checkout.png" width="240"> |

**Ndryshon:** segment Dërgesë/Marrje; tri hapa të numëruar (adresa, kontakti, pagesa); etiketa të përhershme; totali i fiksuar. **Pse:** forma lexohet si radhë hapash. Përmbledhja e produkteve dhe udhëzimet shtesë mbeten, poshtë pagesës (maketa tregon vetëm pjesën e sipërme).

### 5.6 Hyrja dhe regjistrimi (e njëjtë për të gjitha rolet)
| BEFORE (hyrja) | BEFORE (regjistrimi) | AFTER (hyrja) | AFTER (regjistrimi) |
|---|---|---|---|
| <img src="ui-ux-redesign/before/06-hyrja.png" width="200"> | <img src="ui-ux-redesign/before/06b-regjistrimi.png" width="200"> | <img src="ui-ux-redesign/after/06-hyrja.png" width="200"> | <img src="ui-ux-redesign/after/06b-regjistrimi.png" width="200"> |

**Ndryshon:** pa kartelë rrethuese, etiketa brenda fushës, "Krijo llogari" si buton i dytë. **Pse:** fokus te forma. Logjika e `HyrjaForm` dhe `regjistrohu` nuk preket.

#### Vizitori pa llogari (F8)
| Prek `+` ose "Shto në shportë" | Hap skedën Shporta |
|---|---|
| <img src="ui-ux-redesign/after/06c-kerkohet-hyrja.png" width="240"> | <img src="ui-ux-redesign/after/06d-shporta-vizitor.png" width="240"> |

**Vendimi:** "Vazhdo pa llogari" lejon vetëm shfletimin e menysë, ofertave dhe detajeve. Shtimi në shportë dhe porosia kërkojnë hyrje ose regjistrim. **Nuk ka porosi si mysafir.**

### 5.7 Profili
| BEFORE | BEFORE (restoranti) | BEFORE (fundi) | AFTER |
|---|---|---|---|
| <img src="ui-ux-redesign/before/07-profili.png" width="200"> | <img src="ui-ux-redesign/before/07b-profili-restoranti.png" width="200"> | <img src="ui-ux-redesign/before/07c-profili-fshi.png" width="200"> | <img src="ui-ux-redesign/after/07-profili.png" width="200"> |

**Ndryshon:** rreshta të grupuar; forma hapet me "Ndrysho"; "Fshi llogarinë" diskret, me të njëjtin konfirmim. **Pse:** ekran i shkurtër, veprimi i rrezikshëm larg gishtit.

### 5.8 Porositë dhe gjurmimi
| BEFORE lista | BEFORE detaji | BEFORE anulimi | BEFORE toast |
|---|---|---|---|
| <img src="ui-ux-redesign/before/08-porosite.png" width="200"> | <img src="ui-ux-redesign/before/08c-detajet-porosise.png" width="200"> | <img src="ui-ux-redesign/before/08d-detajet-anulimi.png" width="200"> | <img src="ui-ux-redesign/before/08e-anuluar-njoftimi.png" width="200"> |

| AFTER lista | AFTER gjurmimi |
|---|---|
| <img src="ui-ux-redesign/after/08-porosite.png" width="240"> | <img src="ui-ux-redesign/after/08b-gjurmimi.png" width="240"> |

**Ndryshon:** porosia aktive veçohet me progres; historiku kompakt; gjurmimi me hartë të plotë dhe fletë poshtë; stepper horizontal; toast-i rregullohet. **Pse:** përgjigjja për "ku është porosia ime" shihet menjëherë.

### 5.9 Korrieri
| BEFORE | BEFORE (të miat) | BEFORE (profili) |
|---|---|---|
| <img src="ui-ux-redesign/before/09-korrieri-disponueshme.png" width="200"> | <img src="ui-ux-redesign/before/09b-korrieri-te-miat.png" width="200"> | <img src="ui-ux-redesign/before/09c-korrieri-profili.png" width="200"> |

| AFTER lista | AFTER dorëzimi |
|---|---|
| <img src="ui-ux-redesign/after/09-korrieri.png" width="240"> | <img src="ui-ux-redesign/after/09b-dorezimi.png" width="240"> |

**Ndryshon:** përshëndetje në një rresht; numri te skedat; shuma për arkëtim e madhe; thirrja me një prekje; veprimi i fiksuar poshtë. **Pse:** përdoret me një dorë, në lëvizje.

### 5.10 Admini
| BEFORE produktet | BEFORE korrierët | BEFORE shtimi | BEFORE profili |
|---|---|---|---|
| <img src="ui-ux-redesign/before/10c-admin-produktet.png" width="200"> | <img src="ui-ux-redesign/before/10d-admin-korrieret.png" width="200"> | <img src="ui-ux-redesign/before/10e-admin-shto-korrier.png" width="200"> | <img src="ui-ux-redesign/before/10f-admin-profili.png" width="200"> |

| AFTER paneli | AFTER porositë | AFTER produktet |
|---|---|---|
| <img src="ui-ux-redesign/after/10-admin-paneli.png" width="240"> | <img src="ui-ux-redesign/after/10b-admin-porosite.png" width="240"> | <img src="ui-ux-redesign/after/10c-admin-produktet.png" width="240"> |

**Ndryshon:** çelës i qartë hapur/mbyllur (sot butoni tregon gjendjen, jo veprimin); porositë që presin te paneli; rreshta produktesh me çelës disponueshmërie; "Fshi" brenda menysë ⋮. Korrierët marrin të njëjtin rresht kompakt, forma "Shto" hapet me buton. Profilet e adminit dhe korrierit marrin rreshtat e 5.7. **Pse:** shumë produkte në ekran, më pak fshirje aksidentale.

### 5.11 Gjendjet
Të gjitha gjendjet, ekran për ekran, janë te seksioni 13 (kërkesë e detyrueshme).

## 6. Ndryshimet që janë më shumë se pamje (mirato ose refuzo veç e veç)

| Id | Ndryshimi | Çka përdor | Rreziku |
|---|---|---|---|
| F1 | `Alert` pas shtimit zëvendësohet me toast dhe kthim mbrapa | `TopToast` | përdoruesi mund të mos e vërejë |
| F2 | Stepper në kartelën e menysë | `updateQuantity` ekzistues | kufiri 1–20 duhet ruajtur |
| F3 | Shirit "Shiko shportën" te menyja | `useCart` | mbulim i fundit të listës |
| F4 | Baner oferte te menyja | produktet tashmë të ngarkuara | fshihet kur s'ka oferta |
| F5 | Statusi hapur/mbyllur në kokë | `useRestorantin` | koka përdoret nga 3 role |
| F6 | Porositë në pritje dhe veprimi "Fillo përgatitjen" te paneli/lista e adminit | `admin_set_order_status` ekzistues, një query leximi | veprim i shpejtë gabimisht; bllokim i prekjes së dyfishtë |
| F7 | Numrat te skedat (admin, korrier) | të dhënat e ngarkuara | — |
| F8 | "Vazhdo pa llogari" vetëm për shfletim; shtimi në shportë kërkon llogari (**miratuar**) | `useAuth`, `router` | ndryshon sjelljen e sotme: vizitori mund të shtojë në shportë |

Asnjë prej tyre nuk kërkon SQL, varësi të re apo ndryshim të autentikimit.

### 6.1 F8: rregullat

| Veprimi i vizitorit | Sjellja |
|---|---|
| Menyja, ofertat, detaji i produktit, kërkimi | i lirë |
| `+`, "Shto në shportë", stepper | fleta "Hyr për të porositur"; asgjë nuk shtohet |
| Skeda Shporta | ftesë për hyrje ose regjistrim |
| Checkout | ridrejtim te hyrja (ekziston sot) |
| Krijimi i porosisë në server | `create_order` e refuzon pa kyçje (ekziston sot) |

- Pas hyrjes, klienti kthehet te produkti ose menyja ku ishte (`redirect`, që `resolvePostAuthHref` e lejon tashmë). Regjistrimi sot nuk e lexon `redirect`: duhet një shtesë e vogël te `register.tsx`.
- Produktin e shton vetë përdoruesi pas hyrjes; nuk shtohet automatikisht.
- Artikujt që një vizitor i ka tashmë në shportë nuk fshihen; shfaqen pasi të kyçet.
- Admini dhe korrieri pas hyrjes shkojnë te paneli i tyre, si sot.
- `cart-context.tsx`, `sesioni.tsx` dhe `auth/hyrja.ts` nuk preken. Kontrolli bëhet te një hook i vogël i përbashkët, që përdoret nga `home.tsx`, `offers.tsx`, `artikull/[id].tsx` dhe `cart.tsx`.
- Ndërsa sesioni po ngarkohet, butonat e shtimit presin, që klienti i kyçur të mos shohë fletën gabimisht.

## 7. Plani sipas ekranit

| Ekrani / komponenti | Zgjidhja dhe qasja teknike | Skedarët | Varësitë | Rreziku | Testimi | Mbrojtja |
|---|---|---|---|---|---|---|
| Tema | tokenë të rinj, pa fshirë emrat ekzistues | `src/theme/*` | gjithë app | ngjyrë e harruar | të dy temat | vetëm shtim/ndryshim vlerash |
| UI bazë | variante të reja me parazgjedhje të njëjta | `src/components/ui/*` | gjithë app | regresion vizual | të gjitha ekranet | API e props mbetet |
| Toast | `position: 'absolute'`, njësim me `TopToast` | `OrderStatusToastProvider.tsx`, `ui/TopToast.tsx` | Realtime | radha e toast-eve | ndrysho statusin | logjika s'preket |
| Çmimet | `formatEuro` kudo, "Falas" kur 0 | porositë, korrieri, admini, checkout | `money.test.ts` | test i vjetër | `npm test` | vetëm shfaqja |
| Menyja, ofertat | kartela të reja, F2–F5 | `home.tsx`, `offers.tsx`, `ProductCard.tsx`, `AppCompactHeader.tsx` | cart, FlatList | performanca | kërkim, kategori, pa internet | query s'preket |
| Detaji | hero, chip-a, `StickyBar` | `artikull/[id].tsx` | cart | tastiera mbi shënim | shto, kufiri 20, shënimi | `handleAddToCart` ruhet |
| Shporta | rreshta kompaktë, progres | `cart.tsx` | cart context | — | minimumi, heqja, shënimi | context s'preket |
| Checkout | vetëm JSX dhe stile; `Input`, `Button` | `checkout.tsx` | `create_order`, lokacioni | **i lartë** | dërgesë, marrje, mbyllur, pa rrjet, dyfishim | `handleSubmit`, `canSubmit`, idempotency s'preken |
| Hyrja, regjistrimi, fjalëkalimi | pamje | `login.tsx`, `register.tsx`, `harrova-fjalekalimin.tsx`, `auth/hyrja.tsx` | auth | autofill | hyrje për 3 role, OTP | `auth/hyrja.ts` s'preket |
| Profili (3 role) | `ListRow`, forma e palosur | `(tabs)/profile.tsx`, `(admin)/(panel)/profile.tsx`, `(courier)/(panel)/profile.tsx`, `ZonaERrezikut.tsx`, `CilesimetNjoftimePush.tsx` | profile context | ruajtja | ruaj, dil, fshi (llogari prove) | validimet ruhen |
| Porositë, detaji, gjurmimi | kartelë aktive, `ProgressSteps`, fletë mbi hartë | `orders/*`, `OrderStatusStepper.tsx`, `EkranGjurmimitKlientit.tsx` | Realtime, WebView | harta në WebView | porosi e plotë me korrier | hooks s'preken; etiketat nga `getStatusLabel()` |
| Lokacioni, njoftimet | vetëm stile | `ZgjedhesiLokacionit.tsx`, `EkraniNjoftimet.tsx`, `KartaLokacionitKlientit.tsx` | GPS, push | tastiera | leje e refuzuar | logjika s'preket |
| Gjendjet (të gjitha ekranet) | `StateView`, `Skeleton`, banner me veprim; G1–G9 (seksioni 13) | `src/components/ui/*`, ekranet e 13.3 | `useNetworkState`, `supabase-errors.ts` | gjendje bosh e rreme | 13.6 | funksionet e ngarkimit s'preken |
| Vizitori (F8) | kontroll para shtimit, fletë hyrjeje, ftesë te shporta | `home.tsx`, `offers.tsx`, `artikull/[id].tsx`, `cart.tsx`, `register.tsx` | `useAuth`, `resolvePostAuthHref` | klienti i kyçur bllokohet gabimisht | 6.1 për vizitor dhe klient | context-i dhe autentikimi s'preken |
| Korrieri | kokë e shkurtër, `SegmentedControl`, `StickyBar` | `(courier)/**` | `claim_order`, GPS | ndarja e lokacionit | merr → nis → dorëzo | `useCourierTracking` s'preket |
| Admini | rreshta, menu ⋮, F6–F7 | `(admin)/**`, `ProductForm.tsx` | RPC, Realtime/polling | veprim gabim | CRUD, statuset, lirimi, rolet | konfirmimet `Alert` ruhen |

## 8. Fazat

Çdo fazë është degë dhe commit më vete, me miratimin tënd.

| Faza | Përmbajtja | Gati kur |
|---|---|---|
| 0 | Dega, kontrollet bazë, pamjet që mungojnë | gjendja fillestare e shënuar |
| 1 | Tema, komponentët UI, toast-i (P1), çmimet (P2, P3) | typecheck, lint, testet; të gjitha ekranet hapen |
| 2 | Menyja, ofertat, detaji, F8 te shtimi | shtimi dhe kufijtë punojnë; vizitori nuk mund të shtojë |
| 3 | Shporta (edhe e vizitorit), checkout | porosi provë dërgesë dhe marrje |
| 4 | Hyrja, regjistrimi, profilet | 3 rolet hyjnë dhe dalin |
| 5 | Porositë, gjurmimi, lokacioni, njoftimet | statuset ndryshojnë live |
| 6 | Korrieri | rrjedha e plotë në telefon |
| 7 | Admini | produktet, porositë, korrierët |
| 8 | Gjendjet, aksesueshmëria, lëvizja, dokumentet | kriteret e seksionit 11 |

## 9. Rreziqet dhe mbrojtja

- **Nuk preken:** `supabase/`, `.env*`, `app.json`, `eas.json`, `src/lib` (përveç formatimit), `src/auth/hyrja.ts`, `sesioni.tsx`, guard-et e roleve, context-et.
- Para çdo faze: `git status`, që të mos mbishkruhet puna e Enisit.
- Pa varësi të reja, pa rrugë të reja, pa refaktorim të logjikës. Ekranet e mëdha (checkout 855, profile 716 rreshta) ndryshohen vetëm në JSX dhe stile.
- Kthimi: çdo fazë kthehet me `git revert`.

## 10. Testimi

- [ ] `npm run typecheck`, `npm run lint`, `npm test`, `npx expo-doctor`
- [ ] Teste komponentësh për `QuantityStepper`, `SegmentedControl` dhe formatimin e çmimit (me `jest-expo` ekzistues)
- [ ] Navigimi: çdo skedë, kthimi, redirect pas hyrjes për 3 role, hapja nga njoftimi
- [ ] Autentikimi: hyrje, regjistrim, OTP, dalje, fshirje (llogari prove)
- [ ] Shporta: shto, hiq, 1–20, shënim 200, ruajtja pas mbylljes
- [ ] Porosia: dërgesë, marrje, nën minimum, restorant mbyllur, pa rrjet, anulim
- [ ] Korrieri dhe gjurmimi: merr, nis, lokacioni, dorëzo, leje e refuzuar
- [ ] Admini: produkte, statuse, lirim, korrierë, hapje/mbyllje
- [ ] Vizitori (6.1): asnjë rrugë nuk e lejon të shtojë ose të porosisë
- [ ] Matrica e gjendjeve (10.1)
- [ ] `scripts/test-porosi-integration.mjs` vetëm me lejen tënde (krijon porosi reale dhe e mbyll përkohësisht restorantin)

### 10.1 Matrica e gjendjeve

Çdo rresht i 13.3 verifikohet në **të dy temat**, në **tri madhësi ekrani** dhe me **tekst normal e të zmadhuar**.

| Boshti | Vlerat |
|---|---|
| Tema | e çelët, e errët |
| Ekrani | i vogël (iPhone SE, 375×667), mesatar (390×844), i madh (430×932); Android me APK (rreth 360×800) |
| Teksti | parazgjedhja, i madh (~135%), maksimumi i qasshmërisë (~200%) |

Kalon kur: teksti nuk pritet e nuk mbivendoset, butonat arrihen (me lëvizje nëse duhet), shiriti i poshtëm dhe tastiera nuk mbulojnë fushën, kontrasti ≥ 4.5:1.

| Faqja | Ngarkim | Bosh | Gabim | Offline |
|---|---|---|---|---|
| Menyja, ofertat | ✔ | ✔ | ✔ | ✔ |
| Detaji i produktit | ✔ | nuk u gjet | ✔ | ✔ |
| Shporta (klient, vizitor) | ✔ | ✔ | ✔ | ✔ |
| Checkout | dërgimi | shporta bosh | ✔ + validim | ✔ |
| Zgjedhja e lokacionit, harta | ✔ | pa rezultat | ✔ + leje | ✔ |
| Hyrja, regjistrimi, fjalëkalimi | dërgimi | — | ✔ + validim | ✔ |
| Profili (3 role) | ✔ | i pakyçur | ✔ | ✔ |
| Porositë, detaji, gjurmimi | ✔ | ✔ | ✔ | ✔ |
| Njoftimet | ✔ | ✔ | ✔ | ✔ |
| Korrieri (lista, detaji) | ✔ | ✔ | ✔ + GPS | ✔ |
| Admini: paneli, porositë | ✔ | ✔ | ✔ | ✔ |
| Admini: produktet, forma, korrierët | ✔ | ✔ | ✔ | ✔ |

Si nxiten: offline me modalitetin e aeroplanit (para hapjes dhe pasi janë ngarkuar të dhënat); bosh me llogari prove; ngarkimi dhe gabimi i serverit me teste komponentësh (mock, `jest-expo`), ndërsa pamja e tyre me një ndryshim lokal të përkohshëm që nuk commit-ohet. `.env` nuk ndryshohet.

Rezultatet shënohen për çdo faqe me datë, pajisje dhe pamje. Android kërkon telefon real: ky kompjuter nuk ka emulator. Ajo që nuk testohet shënohet "e paverifikuar".

## 11. Kriteret e përfundimit

1. Kontrollet kalojnë dhe lista e seksionit 10 është e plotësuar në telefon.
2. P1–P4, P11, P16, P19 të zgjidhura; çdo ekran krahasohet me maketën e miratuar.
3. Asnjë funksion ekzistues i hequr; asnjë ndryshim në bazë, autentikim apo konfigurim.
4. Tekstet në shqip standard; kontrasti i tekstit ≥ 4.5:1; prekjet ≥ 44 px.
5. Matrica 10.1 e plotësuar për çdo faqe; asnjë "e paverifikuar" pa miratimin tënd.
6. Vizitori mund vetëm të shfletojë; porosia kërkon llogari.
7. Dokumentet e përditësuara dhe raport final me çka mbetet.

## 12. Vendimet

**Të marra**
- Butonat kryesorë `#C2470A` me tekst të bardhë; `#F2600C` ngjyrë e markës.
- F8: vetëm shfletim pa llogari; asnjë porosi si mysafir.
- Gjendjet ngarkim, bosh, gabim, offline merren nga seksioni 13.
- Testimi me matricën 10.1.

**Të hapura**
1. Ndryshimet F1–F7: cilat i pranon?
2. Të dhënat e restorantit dhe përshkrimin ".." i plotëson ti te admini; unë nuk shpik të dhëna.

## 13. Gjendjet globale: ngarkim, bosh, gabim, pa internet

**Kërkesë e detyrueshme për çdo ekran.** Maketat janë te `ui-ux-redesign/states/`. Janë propozime, jo aplikacion i implementuar. Emrat, numrat dhe porositë janë shembuj.

### 13.1 Rregullat

Radha e vendimit. Vetëm një gjendje e plotë shfaqet njëherë.

| # | Kushti | Çka shfaqet |
|---|---|---|
| 1 | Po ngarkohet dhe s'ka të dhëna | skeleton ose tregues me tekst. **Kurrë** gjendje bosh |
| 2 | Pa internet dhe s'ka të dhëna | gjendja "Nuk ka internet" me "Provo përsëri" |
| 3 | Kërkesa dështoi dhe s'ka të dhëna | gjendja e gabimit sipas llojit. **Kurrë** gjendje bosh |
| 4 | Ka të dhëna, por rifreskimi dështoi ose s'ka internet | të dhënat mbeten + banner me "Provo përsëri" |
| 5 | Kërkesa pati sukses dhe lista është bosh | gjendja bosh me veprim |

Llojet e gabimit:

| Lloji | Si njihet | Titulli dhe veprimi |
|---|---|---|
| Internet | `useNetworkState`, `MESAZH_PA_INTERNET` | "Nuk ka internet" · Provo përsëri |
| Server | `MESAZH_PA_PERGJIGJE`, `MESAZH_I_PAPRITUR` | "… nuk u ngarkua" · Provo përsëri |
| Validim | kontrolli i formës | fusha me vijë të kuqe + shpjegim poshtë; pa ekran të plotë |
| Sesion / leje llogarie | `jwt`, `permission denied` | "Duhet të hysh përsëri" / "Nuk ke leje" · Hyr / Kthehu |
| Leje e pajisjes | `expo-location`, njoftimet | shpjegim · Hap Cilësimet + rrugë tjetër |
| Nuk u gjet | përgjigje e suksesshme pa rresht | "Nuk u gjet" · te lista / Kthehu |

Pamja: ilustrim, titull 24 px, shpjegim 17 px, deri në dy butona 54 px (kryesori dhe dytësori). Teksti zmadhohet me cilësimet e telefonit dhe ekrani lëviz kur s'e nxë. Gjuha është e thjeshtë, pa terma teknikë.

### 13.2 Boshllëqet e gjetura në kodin e sotëm

| Id | Problemi | Ku |
|---|---|---|
| G1 | "Porosia nuk u gjet" pa asnjë buton kur mungon `id` | detaji (klient, admin, korrier), gjurmimi |
| G2 | S'ka trajtim të veçantë "pa internet" (harta dhe gjurmimi e kanë) | porositë, detaji, korrieri, paneli, porositë dhe korrierët e adminit, profilet, njoftimet, hyrja/regjistrimi, zgjedhja e lokacionit |
| G3 | Rifreskimi dështon pa asnjë shenjë kur ka të dhëna | porositë e klientit, korrieri, njoftimet, korrierët |
| G4 | Çdo rifreskim i dështuar (edhe polling) e zëvendëson listën me gabim | porositë e adminit |
| G5 | Butoni "Provo përsëri" në fakt kthen te lista | ndrysho produktin |
| G6 | Përdoruesit i shfaqet `.env.local` dhe emri i variablës | `KosovaMap`, kur mungon çelësi |
| G7 | Tregues ngarkimi pa tekst | mbrojtësit e roleve, hapja, njoftimet, profili, checkout |
| G8 | Gabimi i sesionit dhe i shportës si tekst i thjeshtë, jashtë komponentëve | `app/_layout.tsx` |
| G9 | Gjendje bosh pa veprim | kategoria/kërkimi, ofertat, porositë, korrieri, njoftimet |

### 13.3 Çdo gjendje, sipas ekranit

"I ri" = sot nuk ekziston. "Riprovo" thërret funksionin ekzistues të ngarkimit të atij ekrani.

| Ekrani | Gjendja · shkaku | Çka sheh përdoruesi | Veprimi | Maketa |
|---|---|---|---|---|
| Hapja e aplikacionit | ngarkim · sesioni, shporta | logo + "Po hapet Porosia…" | — | — |
| Hapja e aplikacionit | gabim · sesioni, shporta, roli | "Nuk mundëm ta hapim" | Provo përsëri | si 05 |
| Hapja e aplikacionit | mungon konfigurimi; rrëzim ekrani | "Diçka shkoi keq" | Provo përsëri (rrëzimi); instalo versionin e fundit | — |
| Menyja | ngarkim | skeleton i rrjetës + "Po ngarkohet menyja…" | — | 01 |
| Menyja | gabim serveri | "Menyja nuk u ngarkua" | Provo përsëri | 05 |
| Menyja | pa internet, pa të dhëna | "Nuk ka internet" | Provo përsëri · Shiko shportën (i ri, vetëm për të kyçurit) | 06, 23 |
| Menyja | pa internet, me të dhëna | banner mbi listë | Provo përsëri (i ri) | si 07 |
| Menyja | kërkim/kategori pa rezultat | "Nuk gjetëm …" | Shfaq krejt menynë (i ri) | 19 |
| Ofertat | ngarkim · gabim · pa internet | si menyja | Provo përsëri | si 01, 05, 06 |
| Ofertat | bosh | "Sot s'ka oferta" | Shko te menyja (i ri) | si 03 |
| Detaji i produktit | ngarkim | skeleton i fotos dhe tekstit | — | si 01 |
| Detaji i produktit | gabim · nuk u gjet | "Produkti nuk u gjet" | Provo përsëri · Kthehu (i ri) | si 20 |
| Detaji i produktit | pa internet | banner; butoni "Pa internet" | Provo përsëri | si 07 |
| Shporta | ngarkim | "Po ngarkohet shporta…" | — | si 02 |
| Shporta | bosh | "Shporta është bosh" | Shko te menyja | 03 |
| Shporta | vizitor i pakyçur | "Hyr për të porositur" | Hyr · Krijo llogari | `after/06d` |
| Shporta | gabim i ruajtjes në telefon | banner i kuq | Provo përsëri | si 08 |
| Shporta | pa internet | banner; artikujt mbeten | Provo përsëri | si 07 |
| Checkout | duke dërguar | butoni "Duke dërguar…" me rrotë, i bllokuar | — | — |
| Checkout | validim | fusha e kuqe me shpjegim | korrigjo | 24 |
| Checkout | lidhja u ndërpre, rezultati i panjohur | banner i kuq | Provo përsëri (i njëjti `idempotency_key`) · Shiko porositë e mia (i ri) | 08 |
| Checkout | restoranti mbyllur, minimumi, produkt i padisponueshëm | banner me shkakun | Kthehu te shporta (i ri) | si 08 |
| Checkout | shporta bosh | "Shporta është bosh" | Shko te menyja | si 03 |
| Zgjedhja e lokacionit | leje e refuzuar / GPS fikur | "Nuk e shohim vendndodhjen" | Hap Cilësimet · Zgjidh në hartë | 09 |
| Zgjedhja e lokacionit | kërkimi dështoi / pa rezultat / jashtë Kosovës | banner nën kërkim | Provo përsëri | si 07 |
| Harta (kudo) | ngarkim · gabim · pa internet · pa çelës | "Harta nuk u ngarkua" (pa terma teknikë) | Provo përsëri | 11 |
| Hyrja | duke dërguar; validim; kredenciale gabim; pa internet | banner dhe fusha | korrigjo / Provo përsëri · Harrova fjalëkalimin | 22 |
| Regjistrimi | validim; email i zënë; pa internet; server | banner dhe fusha | korrigjo / Provo përsëri | si 22 |
| Harrova fjalëkalimin | dërgim; email/kod gabim; kod i skaduar; pa internet | banner në hapin përkatës | Dërgo kodin përsëri · Kthehu | si 22 |
| Profili (3 role) | ngarkim · gabim · pa internet | skeleton / gjendja e gabimit | Provo përsëri | si 02, 05, 06 |
| Profili | i pakyçur | "Nuk je i kyçur" | Hyr · Regjistrohu | si 21 |
| Profili | ruajtja ose fshirja dështoi | mesazh me shkakun | Provo përsëri | — |
| Porositë e mia | ngarkim | skeleton + tekst | — | 02 |
| Porositë e mia | bosh · i pakyçur | "Ende nuk ke porosi" | Shko te menyja (i ri) / Hyr | 04 |
| Porositë e mia | pa internet me të dhëna | banner | Provo përsëri (i ri) | 07 |
| Porositë e mia | gabim pa të dhëna | "Porositë nuk u ngarkuan" | Provo përsëri | si 13 |
| Detaji i porosisë (klient) | ngarkim · gabim · nuk u gjet | "Porosia nuk u gjet" | te porositë · Kthehu | 20 |
| Detaji i porosisë (klient) | anulimi dështoi | mesazh me shkakun | Rifresko | — |
| Gjurmimi | korrieri s'është nisur; pa sinjal | tekst në fletën poshtë | — (përditësohet vetë) | — |
| Gjurmimi | harta dështoi / pa adresë në hartë | "Harta nuk u ngarkua" | Provo përsëri · Shiko detajet | 11 |
| Gjurmimi | dorëzuar / anuluar | ekran përfundimi | Shiko porosinë | — |
| Njoftimet | ngarkim · gabim · pa internet | tregues me tekst / gabimi | Provo përsëri | si 02, 05 |
| Njoftimet | bosh | "Nuk ke njoftime" | Kthehu (i ri) | 18 |
| Njoftimet push | leje e refuzuar / dështim | shpjegim | Hap Cilësimet | si 09 |
| Korrieri, lista | ngarkim · gabim · pa internet | skeleton / gabimi / banner | Provo përsëri | si 02, 13, 07 |
| Korrieri, lista | bosh (të disponueshme, të miat) | "S'ka porosi për momentin" | Rifresko (i ri) | 17 |
| Korrieri, marrja | porosia u mor nga tjetri / dështoi | mesazh | Rifresko listën | — |
| Korrieri, detaji | GPS fikur / leje e refuzuar | banner; dorëzimi vazhdon | Hap Cilësimet | 10 |
| Korrieri, detaji | ngarkim · gabim · nuk u gjet · veprimi dështoi · telefoni s'hapet | si te klienti / mesazh | Provo përsëri · Kthehu | si 20 |
| Paneli i adminit | ngarkim | skeleton + tekst | — | 12 |
| Paneli i adminit | gabim · pa internet · hapja/mbyllja dështoi | gabimi; **pa numra 0 të rremë** | Provo përsëri | si 13 |
| Porositë e adminit | gabim pa të dhëna | "Porositë nuk u ngarkuan" | Provo përsëri | 13 |
| Porositë e adminit | gabim me të dhëna | lista mbetet + banner (rregullon G4) | Provo përsëri | si 07 |
| Porositë e adminit | bosh sipas skedës | "Asnjë porosi në pritje" | Rifresko (i ri) | 14 |
| Detaji (admin) | ngarkim · gabim · nuk u gjet · statusi/lirimi dështoi | si te klienti / mesazh | Provo përsëri · Kthehu | si 20 |
| Produktet (admin) | bosh | "Menyja është bosh" | Shto produkt | 15 |
| Produktet (admin) | ngarkim · gabim · kërkim bosh · fshirja/ndryshimi dështoi | skeleton / gabimi / "Nuk u gjet" | Provo përsëri / Pastro kërkimin | si 12, 13, 19 |
| Shto / ndrysho produkt | ngarkim; validim; pa internet; ruajtja dështoi; nuk u gjet | tregues, fusha të kuqe, banner | Provo përsëri · Kthehu te produktet (rregullon G5) | si 08 |
| Korrierët (admin) | bosh | "Ende nuk ka korrierë" | Shto korrier | 16 |
| Korrierët (admin) | ngarkim · gabim · shtimi/heqja dështoi | skeleton / gabimi / mesazh | Provo përsëri | si 12, 13 |
| Kudo | sesion i skaduar | "Duhet të hysh përsëri" | Hyr · Vazhdo te menyja | 21 |

"si NN" = e njëjta përbërje si maketa NN, me tekstin e atij ekrani.

### 13.4 Maketat

![Fleta 1](ui-ux-redesign/states/fleta-1.png)
![Fleta 2](ui-ux-redesign/states/fleta-2.png)
![Fleta 3](ui-ux-redesign/states/fleta-3.png)
![Fleta 4](ui-ux-redesign/states/fleta-4.png)

### 13.5 Qasja teknike (pas miratimit)

- `StateView` i ri te `src/components/ui/` (ilustrim, titull, shpjegim, dy veprime). `EmptyState`, `ErrorState`, `LoadingState` e përdorin, me props-et e sotme të ruajtura.
- `Skeleton` i ri; `Banner` merr një veprim opsional.
- Ilustrimet janë vizatime origjinale SVG te `assets/illustrations/`, me variant për temë të errët, të shfaqura me `expo-image` (i instaluar; mbështetja verifikohet te dokumentet e SDK 58). Pa varësi të re.
- Lloji i gabimit nxirret nga mesazhet ekzistuese të `supabase-errors.ts` me një funksion të vogël ndihmës. SQL dhe RPC nuk preken.
- Radha: komponentët në fazën 1, pastaj gjendjet e secilit ekran në fazën e vet (2–7). Faza 8 i kontrollon të gjitha.

### 13.6 Si testohet

Për çdo rresht të 13.3: modaliteti i aeroplanit (para hapjes dhe pasi janë ngarkuar të dhënat), leja e lokacionit e refuzuar, llogari pa porosi, shportë bosh, rrjet i ngadaltë, temë e errët, tekst i zmadhuar.

## 14. Gjendja e zbatimit (26 dhjetor 2026)

Seksionet 0–13 e përshkruajnë planin siç u shkrua para zbatimit.

| Faza | Gjendja |
|---|---|
| 1–7 | të bashkuara në `master` |
| 8 | gjendjet e hapjes (G7, G8), «Zvogëlo lëvizjen», shkallëzimi i butonit, rolet për lexuesin e ekranit, prekjet 44 px, kontrasti i ziles |

**Ndryshimet e seksionit 6:** F1–F8 u pranuan dhe u zbatuan. F6 dhe F7 u shtuan më 26 dhjetor, pas fazave 1–8, dhe ende nuk janë provuar në telefon.

**Ende e paverifikuar** (kriteret 1, 2 dhe 5 të seksionit 11):

- [ ] Matrica 10.1: dy temat, tri madhësi ekrani, teksti i zmadhuar
- [ ] VoiceOver / TalkBack nëpër rrjedhat kryesore
- [ ] Android me APK në telefon real
- [ ] `scripts/test-porosi-integration.mjs` (vetëm me leje)
