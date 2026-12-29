# Historiku i testimeve me përdorues

Ky dokument shënon testimin e aplikacionit **Porosia** me persona jashtë ekipit. Udhëzimet për testuesit gjenden te [udhezuesi-i-testuesve.md](udhezuesi-i-testuesve.md).

## Qëllimi i testimit

Të shihet nëse njerëz që nuk kanë punuar në aplikacion mund ta instalojnë atë dhe t'i kryejnë veprimet kryesore si klient dhe si korrier, si dhe të mblidhen gabimet që hasin.

## Mjedisi

| Fusha | Vlera |
|---|---|
| Periudha e testimit | User 1–5: 16–23 dhjetor 2026; User 6 dhe 7: 26 dhjetor 2026 |
| Versioni i APK-së | User 1–5: versioni i parë, i papublikuar në GitHub (numri: nuk është shënuar); User 6 dhe 7: nuk është shënuar |
| Shpërndarja | User 1–5: APK-ja iu dërgua 5 personave të njohur; User 6 dhe 7: nuk është shënuar |
| Pajisjet | Telefona Samsung (Android) |
| Modeli i telefonave | User 6: Samsung A53; User 7: Samsung Galaxy A06; User 1–5: nuk është shënuar |
| Versioni i Android-it | nuk është shënuar |
| Gjetja e testuesve | Testuesit i gjetëm bashkë Artiola dhe Enisi |
| Ndihma gjatë testimit | Secili testues i kreu testimet pa ndihmë nga ne |
| Llogaritë | User 1–5 krijuan llogari me email personal; User 6 u regjistrua (lloji i email-it nuk është shënuar) |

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

**Përmbledhje:** 7 testues, prej tyre 5 klientë dhe 2 korrierë.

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

## Përfundimi

- **Gjithsej:** 4 gjetje dhe 1 sugjerim (S1).
- **Të rregulluara:** 2 (G1, G2).
- **Të rregulluara në kod, të paverifikuara në telefon:** 1 (G4).
- **Të hapura:** 0 (G3 rregulluar në kod, pa verifikim në telefon).

Rregullimet e G1 dhe G2 **nuk janë ritestuar nga përdoruesit**.

## Çfarë nuk u testua ose nuk u shënua

- Testimi i rolit Administrator nga këta persona nuk është raportuar.
- Rezultati i çdo funksionaliteti për secilin nga User 1–5 veç e veç.
- Data e saktë brenda periudhës 16–23 dhjetor për secilin nga User 1–5.
- Numri i versionit dhe commit-i i APK-së.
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

### Për t'u rregulluar më vonë

- [ ] Sjellja pa internet: të rishikohet përvoja e përshkruar më sipër (mesazhet dhe butonat e çaktivizuar).

### Ende pa u provuar

- [ ] Hapja pa internet me APK-në e re (pas PR #94)
- [ ] Instalimi në telefonin e një ekipi tjetër
