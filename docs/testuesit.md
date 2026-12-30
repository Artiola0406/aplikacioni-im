# Historiku i testimeve me përdorues

Ky dokument shënon testimin e aplikacionit **Porosia** me persona jashtë ekipit. Udhëzimet për testuesit gjenden te [udhezuesi-i-testuesve.md](udhezuesi-i-testuesve.md).

## Qëllimi i testimit

Të shihet nëse njerëz që nuk kanë punuar në aplikacion mund ta instalojnë atë dhe t'i kryejnë veprimet kryesore si klient dhe si korrier, si dhe të mblidhen gabimet që hasin.

## Mjedisi

| Fusha | Vlera |
|---|---|
| Periudha e testimit | User 1–5: 16–23 dhjetor 2026; User 6 dhe 7: 26 dhjetor 2026; User 8–14: data nuk është shënuar |
| Versioni i APK-së | User 1–5: versioni i parë, i papublikuar në GitHub (numri: nuk është shënuar); User 6–14: nuk është shënuar. Të 14 testuesit e testuan përmes APK-së |
| Shpërndarja | User 1–5: APK-ja iu dërgua 5 personave të njohur; User 6–14: nuk është shënuar |
| Pajisjet | Të 14 testuesit: telefona Samsung (Android), me APK |
| Modeli i telefonave | User 6: Samsung A53; User 7: Samsung Galaxy A06; User 1–5 dhe 8–14: nuk është shënuar |
| Versioni i Android-it | nuk është shënuar |
| Gjetja e testuesve | Testuesit i gjetëm bashkë Artiola dhe Enisi |
| Ndihma gjatë testimit | User 1–7 i kryen testimet pa ndihmë nga ne; User 8–14: nuk është shënuar |
| Llogaritë | User 1–5 krijuan llogari me email personal; User 6 u regjistrua (lloji i email-it nuk është shënuar); User 7–14: nuk është shënuar |

## Testuesit

| ID | Pajisja | Roli |
|---|---|---|
| User 1 | Samsung Android | Klient |
| User 2 | Samsung Android | Klient |
| User 3 | Samsung Android | Klient |
| User 4 | Samsung Android | Klient |
| User 5 | Samsung Android | Korrier |
| User 6 | Samsung A53 (Android) | Klient |
| User 7 | Samsung Galaxy A06 (Android) | Korrier |
| User 8 | Samsung Android | Klient |
| User 9 | Samsung Android | Klient |
| User 10 | Samsung Android | Klient |
| User 11 | Samsung Android | Klient |
| User 12 | Samsung Android | Klient |
| User 13 | Samsung Android | Klient |
| User 14 | Samsung Android | Korrier |

**Përmbledhje:** 14 testues, të gjithë me APK në telefona Samsung: 11 klientë (User 1–4, 6, 8–13) dhe 3 korrierë (User 5, 7, 14). User 8–13 u regjistruan me rolin `customer`, User 14 me rolin `driver`.

## Funksionalitetet e testuara

Listat tregojnë **çfarë u testua**. Rezultati i secilës pikë për secilin testues veç e veç nuk është shënuar.

### Si klient (User 1–4)

- Regjistrimi me email
- Hyrja në llogari
- Menyja dhe produktet
- Shtimi i produkteve në shportë
- Krijimi dhe konfirmimi i porosisë
- Leja e lokacionit dhe gjetja e adresës
- Pritja derisa administratori ta pranojë porosinë
- Njoftimi kur fillon përgatitja
- Njoftimi kur porosia është gati
- Përcjellja e porosisë pasi e merr korrieri
- Lokacioni i korrierit në hartë
- Njoftimi i dorëzimit
- Historiku i porosive

### Si korrier (User 5)

- Lista e porosive të disponueshme
- Marrja e një porosie
- Lokacioni dhe adresa e klientit
- Hapja e lokacionit në Google Maps
- Shënimi i porosisë si e dorëzuar

### User 6 (klient, 26 dhjetor 2026)

Këto rezultate vlejnë vetëm për User 6. Sipas raportit, funksionuan:

- Instalimi
- Regjistrimi dhe hyrja (hyrja funksionoi, por me problemin e tastierës, G4)
- Menyja dhe ofertat
- Shtimi i produkteve në shportë
- Porosia me dërgesë
- Porosia me marrje në lokal
- Anulimi i një porosie «Në pritje»
- Njoftimet për statusin
- Gjurmimi i korrierit në hartë
- Historiku i porosive
- Ndryshimi i të dhënave të profilit

### User 7 (korrier, 26 dhjetor 2026)

- **Statusi i përgjithshëm:** funksional; nuk u hasën gabime teknike.
- Llogaria e korrierit punon normalisht dhe të gjithë butonat e funksionet në faqe ekzekutohen siç duhet.
- Nuk u vërejtën probleme të tjera për këtë rol.

## Sugjerimet

| ID | Nga | Sugjerimi | Statusi |
|---|---|---|---|
| S1 | User 7 | Të ndahet paneli i korrierit: «Porositë» (lista dhe menaxhimi) dhe «Profili» (të dhënat dhe cilësimet) | Bërë në kod, e paverifikuar në telefon |
| S2 | User 8 | Të punohet më shumë në UI/UX | Bërë në kod; ridizajni i 26 dhjetorit u provua pjesërisht (`beta.2`), ndryshimet e 29 dhjetorit nuk janë shënuar si të provuara |
| S3 | User 9 | Të ndryshohet logoja e aplikacionit | Bërë |
| S4 | User 10 | Porosia të konfirmohet edhe pa qasje në lokacion; adresa të mund të shkruhet me dorë | Bërë në kod, e paritestuar në telefon |

## Sugjerimet e User 8–10 dhe commit-at

Lidhja është bërë duke kontrolluar ndryshimet e secilit commit. Data kur u dhanë këto sugjerime nuk është shënuar.

### S2 (User 8): përmirësimi i UI/UX

| Commit | Data | PR | Ndryshimi |
|---|---|---|---|
| `7d42749` | 26 dhj. | #80 | Ngjyrat dhe kontrasti, butonat, fushat, gjendjet, formati i çmimit |
| `19e330a` | 26 dhj. | #81 | Menyja, ofertat, detaji i produktit, ilustrimet |
| `6010517` | 26 dhj. | #82 | Shporta dhe checkout-i |
| `df6c60d` | 26 dhj. | #83 | Hyrja, regjistrimi, rikuperimi dhe profilet |
| `fe8c924` | 26 dhj. | #84 | Porositë, gjurmimi, lokacioni dhe njoftimet |
| `f602a9e` | 26 dhj. | #85 | Ekranet e korrierit |
| `19e9317` | 26 dhj. | #86 | Ekranet e adminit |
| `672a822` | 26 dhj. | #87 | Gjendjet e hapjes dhe aksesueshmëria |
| `1bdfa8d` | 26 dhj. | #88 | Nisja e përgatitjes nga lista dhe numrat te skedat |
| `2fe5d50` | 29 dhj. | #92 | Baneri i ofertave që ndërrohet, «Shfaq më shumë», shiriti i statusit, rregullime te hyrja dhe profili |
| `500efd1` | 29 dhj. | #93 | Logoja majtas në kokë dhe logoja te regjistrimi |

### S3 (User 9): logoja e re

| Commit | Data | PR | Ndryshimi |
|---|---|---|---|
| `1ef0706` | 29 dhj. | #92 | Logo e re: ikona e aplikacionit dhe e Android-it, splash, tema e errët, njoftimet |

Më 29 dhjetor logoja e re u vendos edhe te ikona dhe grafika e Google Play (`assets/store/`) dhe te faqja e privatësisë; këto ndryshime nuk kanë ende commit.

### S4 (User 10): porosia pa lokacion dhe adresa me shkrim

| Commit | Data | PR | Ndryshimi |
|---|---|---|---|
| `2fe5d50` | 29 dhj. | #92 | Fusha «Adresa me shkrim» te checkout-i, krahas pikës në hartë |
| `500efd1` | 29 dhj. | #93 | Porosia konfirmohet vetëm me adresë të shkruar (së paku 5 karaktere), pa pikë në hartë dhe pa leje lokacioni (migrimi 33) |

Migrimi 33 është ekzekutuar në Supabase. APK-ja me `500efd1` do të ndërtohet më vonë, prandaj ky ndryshim nuk është ritestuar. Për porositë pa pikë në hartë nuk ka gjurmim të korrierit.

## Gjetjet

| ID | Gjetja | Statusi | Commit-i |
|---|---|---|---|
| G1 | Disa butona kishin ngjyra që dukeshin si të çaktivizuar, edhe pse funksiononin | Rregulluar | nuk është shënuar |
| G2 | Pasi shkruhej numri i telefonit në profil, nuk mund të ndryshohej më | Rregulluar | nuk është shënuar |
| G3 | Adresa u plotësua dhe u shtyp konfirmo, por nuk u ruajt në profil | **Rregulluar në kod, e paverifikuar në telefon** | `fad3e30` |
| G4 | Te «Hyrja» tastiera e mbulon fushën e fjalëkalimit (User 6) | **Rregulluar në kod, e paverifikuar në telefon** | `7452bdd` (PR #74) |

Për rolin Korrier nuk u raportuan gabime.

## Detajet e gjetjeve

### G1: Butonat dukeshin si të çaktivizuar

- **Përshkrimi:** disa butona kishin ngjyra që dukeshin si të çaktivizuar, edhe pse funksiononin.
- **Butonat e përmendur:** «Dil», «Fshi llogarinë» dhe «Konfirmo porosinë».
- **Statusi:** rregulluar.
- **Commit-i:** nuk është shënuar.
- **Ritestimi nga përdoruesit:** nuk është bërë.

### G2: Numri i telefonit nuk mund të ndryshohej

- **Përshkrimi:** pasi shkruhej numri i telefonit në profil, ai nuk mund të ndryshohej më.
- **Statusi:** rregulluar.
- **Commit-i:** nuk është shënuar.
- **Ritestimi nga përdoruesit:** nuk është bërë.

### G3: Adresa nuk u ruajt në profil

- **Testuesi:** User 11.
- **Përshkrimi:** testuesi e plotësoi adresën dhe shtypi «Konfirmo», por adresa nuk u ruajt në profil.
- **Statusi:** rregulluar në kod, e paverifikuar në telefon.
- **Commit-i:** `fad3e30` (PR Refs #50).

**Shkaku i vërtetuar (kod):** «Konfirmo» te harta vendos adresën vetëm për checkout-in (`vendosZgjedhjenCheckout`); ruajtja në databazë ndodh vetëm pas porosisë së suksesshme me kutinë «Ruaj si adresë të profilit» (`saved_address`, `saved_lat`, `saved_lng`). Fusha «Adresa e ruajtur» te Profili lexonte `default_address`, prandaj `saved_address` nuk shihej. **Rregullimi:** rresht vetëm për lexim «Adresa e dërgesës (nga harta)» te `profile.tsx`.

**Hapat e riprodhimit** (të rindërtuar nga përshkrimi dhe nga kodi; hapat e saktë të testuesit nuk janë shënuar):

1. Hyr me një llogari klienti.
2. Shto produkte me vlerë së paku 5.00 € dhe te «Shporta» shtyp «Vazhdo».
3. Te «Përfundo porosinë» zgjidh «Dërgesë» dhe shtyp «Zgjidh adresën në hartë» (ose «Ndrysho lokacionin»).
4. Zgjidh adresën dhe shtyp «Konfirmo».
5. Kthehu dhe hape skedën «Profili».
6. Shiko fushën «Adresa e ruajtur».

**Sjellja e vërejtur:** adresa nuk gjendet te profili.

**Sjellja e pritur:** adresa e konfirmuar ruhet dhe shihet te profili, ose aplikacioni e tregon qartë se si ruhet.

**Ritestimi në telefon (pas `fad3e30`):** nuk është bërë ende. Lista e provës: llogari pa adresë; porosi me kutinë e shënuar (adresa del menjëherë te «Adresa e dërgesës (nga harta)»); mbyll/hap aplikacionin; porosi pa kutinë (adresa e vjetër e hartës s’ndryshon); ruaj emrin te profili (adresa nga harta s’fshihet); modë e errët; adresë shumë e gjatë.

### G4: Tastiera e mbulon fushën e fjalëkalimit

| Fusha | Vlera |
|---|---|
| Testuesi | User 6 (klient) |
| Data | 26 dhjetor 2026 |
| Telefoni | Samsung A53 |
| Ekrani | Hyrja |
| Rëndësia | e mesme |
| Pamje ekrani | nuk është shënuar |
| Sugjerime | nuk është shënuar |
| Issue | [#72](https://github.com/Artiola0406/aplikacioni-im/issues/72) |

**Hapat:**

1. Hapa ekranin e hyrjes.
2. Preka fushën e fjalëkalimit.
3. Fillova të shkruaj.

**Çfarë pritej:** fusha e fjalëkalimit të mbetet e dukshme mbi tastierë.

**Çfarë ndodhi:** tastiera e mbulon fushën e fjalëkalimit dhe nuk shihet çfarë po shkruhet.

**Shkaku i mundshëm (nga leximi i kodit):** ekrani ka header, por lartësia e tij nuk llogaritej kur hapej tastiera (`keyboardVerticalOffset` ishte 0 në Android).

**Rregullimi (PR #74, i bashkuar në `master`):** te `src/app/login.tsx` lartësia e header-it i jepet `EkraniMeTastiere`. I njëjti ndryshim u bë si masë parandaluese te `register.tsx` dhe `harrova-fjalekalimin.tsx` (atje problemi nuk është raportuar). **Statusi:** rregulluar në kod, e paverifikuar në telefon; duhet testuar me APK të re.

## Commit-at sipas kërkesave të testuesve

Nga sugjerimet dhe gjetjet e testuesve janë bërë **15 commit-a**.

| Kërkesa | Testuesi | Commit-at | Numri |
|---|---|---|---|
| S1: ndarja e panelit të korrierit | User 7 | `2093c61` | 1 |
| S2: përmirësimi i UI/UX | User 8 | `7d42749`, `19e330a`, `6010517`, `df6c60d`, `fe8c924`, `f602a9e`, `19e9317`, `672a822`, `1bdfa8d`, `2fe5d50`, `500efd1` | 11 |
| S3: logoja e re | User 9 | `1ef0706` | 1 |
| S4: adresa me shkrim | User 10 | `2fe5d50`, `500efd1` (të numëruara te S2) | 0 |
| G3: adresa në profil | User 11 | `fad3e30` | 1 |
| G4: tastiera te hyrja | User 6 | `7452bdd` | 1 |

## Përfundimi

- **Testues:** 14, të gjithë me APK në telefona Samsung.
- **Gjithsej:** 4 gjetje (G1–G4) dhe 4 sugjerime (S1–S4).
- **Të rregulluara:** 2 (G1, G2).
- **Të rregulluara në kod, të paverifikuara në telefon:** 1 (G4).
- **Të hapura:** 0 (G3 rregulluar në kod, pa verifikim në telefon).

Rregullimet e G1 dhe G2 **nuk janë ritestuar nga përdoruesit**.

## Çfarë nuk u testua ose nuk u shënua

- Testimi i rolit Administrator nga këta persona nuk është raportuar.
- Rezultati i çdo funksionaliteti për secilin nga User 1–5 veç e veç.
- Data e saktë brenda periudhës 16–23 dhjetor për secilin nga User 1–5.
- Numri i versionit dhe commit-i i APK-së.
- Data, modeli i telefonit dhe funksionalitetet e testuara nga User 8–14.
- Gjetje ose sugjerime nga User 12–14.
- Modeli i telefonave të User 1–5 dhe versioni i Android-it për të gjithë.
- Komentet dhe vlerësimet e testuesve.
- Testimi në iPhone nga persona jashtë ekipit.

## Provat e ekipit

Provat e bëra nga vetë ekipi në telefon, veçmas nga testuesit jashtë ekipit.

### 24 dhjetor 2026 — APK `v1.0.0-beta.1`

- Kodi: commit `cd57df9`
- Build: EAS, profili `preview` (Android)
- Provoi: ekipi

| # | Prova | Hapat | Rezultati |
|---|---|---|---|
| 1 | Njoftimet push | Klienti lejon njoftimet, bën porosi dhe mbyll ekranin; admini shtyp «Fillo përgatitjen» | Kaloi: njoftimi erdhi menjëherë |
| 2 | Ndërrimi i llogarisë | Dalje dhe hyrje me llogari tjetër në të njëjtin telefon | Kaloi: njoftimet e llogarisë së parë nuk vijnë më në atë telefon |
| 3 | Porosia e plotë | Klienti porosit, admini e përgatit, korrieri e merr, niset dhe e dorëzon | Kaloi |

#### Sjellja pa internet

Aplikacioni nuk u rrëzua. U vërejt:

- **Profili i pangarkuar:** del «Profili nuk u lexua» me mesazhin për internetin dhe butonin «Provo përsëri». Nuk ka ridrejtim automatik, që të mos hapet paneli i gabuar.
- **Profili i ngarkuar:** aplikacioni hapet dhe lart del njoftimi «Pa lidhje interneti».
- **Butonat «+» dhe të porosive:** janë të çaktivizuar.
- **Veprimet e tjera:** del një mesazh gabimi për internetin me butonin «Provo përsëri».

### 26 dhjetor 2026 — APK `v1.0.0-beta.2`, Samsung A54 (Android)

- APK: `v1.0.0-beta.2` (commit `309c572`)
- Provoi: ekipi

| # | Prova | Hapat | Rezultati |
|---|---|---|---|
| 1 | Porosia e plotë | Bëhet porosia, admini e pranon dhe e shënon gati, korrieri e merr dhe e dorëzon | Kaloi |
| 2 | Lokacioni | Gjatë porosisë së mësipërme | Kaloi |

Sipas ekipit, gjithçka që u provua me këtë APK punoi. Provat e tjera nuk janë shënuar një nga një.

### 29 dhjetor 2026 — tri provat «nuk rrëzohet», telefon Android (Samsung)

- APK: ndërtuar nga commit `3b4e6c5`
- Provoi: ekipi

| # | Prova | Hapat | Rezultati |
|---|---|---|---|
| 1 | Pa internet, aplikacioni i hapur | Modaliteti i aeroplanit; shfletohen menyja, shporta dhe porosia | Kaloi: dalin njoftimet për internetin, menyja e fundit mbetet dhe porosia nuk mund të vazhdohet |
| 2 | Pa internet, pas mbylljes dhe rihapjes | Aplikacioni mbyllet dhe hapet përsëri pa internet | **Nuk kaloi:** doli vetëm «Profili nuk u lexua» dhe nuk lejohej asgjë tjetër (nuk u rrëzua) |
| 3 | Leja e lokacionit e refuzuar | Refuzohet leja gjatë përdorimit | Kaloi; paralajmërimi u shfaq vetëm në krye të faqes |
| 4 | Fusha bosh ose të gabuara | Hyrja, regjistrimi dhe checkout-i | Kaloi |

#### Rregullimi i hapjes pa internet (PR #94)

- **Shkaku:** profili, menyja dhe orari lexoheshin vetëm nga serveri, prandaj pas rihapjes pa internet nuk kishte çka të shfaqej.
- **Rregullimi:** pas çdo leximi të suksesshëm, ato ruhen në telefon (`src/lib/ruajtja-lokale.ts`) dhe përdoren kur serveri nuk arrihet. Kopja e profilit fshihet në dalje nga llogaria.
- **Çka punon pa internet:** hapja e aplikacionit, menyja, ofertat, faqja e produktit, shporta dhe profili (vetëm lexim).
- **Çka kërkon internet:** konfirmimi i porosisë, ruajtja e ndryshimeve dhe historiku i porosive pas rihapjes.
- **Ritestimi në telefon:** nuk është bërë ende.

### 29 dhjetor 2026 — njoftimet push jashtë aplikacionit

- Provoi: Artiola, telefon Android
- **Rezultati:** kaloi. Njoftimet vijnë mirë me aplikacionin jashtë ekranit dhe shfaqen me logon e Porosia.

### 29 dhjetor 2026 — APK `v1.0.0-beta.3`, telefon Samsung

- APK: `v1.0.0-beta.3` (commit `b4ba41a`)
- SHA-256: `ae5ef5cfbdc5c5386793ab602fc79255f1dab15e8485a679ca6c643857def53d`

| # | Prova | Rezultati |
|---|---|---|
| 1 | Logoja e re (ikona, splash, hyrja, menyja; tema e errët) | Kaloi: logoja e re del kudo |
| 2 | Hapja pa internet pas mbylljes së aplikacionit | Kaloi me vërejtje: njoftimet për internetin dalin të gjitha, por ikona (trekëndësh me «!») mund të mos kuptohet |
| 3 | Dërgesë vetëm me adresë të shkruar, pa pikë në hartë | Kaloi: porosia shkon vetëm me adresë të shkruar |
| 4 | Korrieri pa leje lokacioni: paralajmërimi | **Me gabim:** paralajmërimi shfaqet, por harta tregon «Harta nuk u ngarkua» edhe pse telefoni ka rrjet |
| 5 | Leja e dhënë më vonë te Cilësimet: gjurmimi rifillon | Kaloi |
| 6 | Regjistrimi me telefon bosh ose të gabuar | Kaloi |
| 7 | Porosia e plotë: klienti, admini, korrieri | Kaloi |
| 8 | Njoftimi me aplikacion të mbyllur | Kaloi |
| 9 | Ofertat që ndërrohen dhe «Shfaq më shumë» | Kaloi |

### 30 dhjetor 2026 — APK `v1.0.0-beta.4`

- APK: `v1.0.0-beta.4` (commit `2a2b778`), [Release](https://github.com/Artiola0406/aplikacioni-im/releases/tag/v1.0.0-beta.4)
- SHA-256: `3f59cd528e436e8b2a3d81c7e2cc9f83a7f7a07f90815208a56c39ba08e16199`
- Ndryshimet: butonat bllokohen pa internet (PR #100); ikona pa internet, leximi i parë dhe dritarja e anulimit (PR #98).
- Provoi: ekipi, në telefon
- **Rezultati:** kaloi. Sipas ekipit, të gjitha funksionojnë, përfshirë butonat pa internet dhe hartën e korrierit kur refuzohet leja e lokacionit.

### Për t'u rregulluar më vonë

- [x] Sjellja pa internet: të rishikohet përvoja e përshkruar më sipër (mesazhet dhe butonat e çaktivizuar).
- [x] Ikona dhe mesazhi i gjendjes pa internet (prova 2, beta.3)
- [x] Harta e korrierit kur refuzohet leja e lokacionit (prova 4, beta.3; e konfirmuar me `beta.4`)

### Ende pa u provuar

- [x] Hapja pa internet me `v1.0.0-beta.3` (pas PR #94)
- [ ] Instalimi në telefonin e një ekipi tjetër
- [x] `v1.0.0-beta.4` pa internet në tri rolet: butonat bllokohen dhe aktivizohen kur kthehet rrjeti
