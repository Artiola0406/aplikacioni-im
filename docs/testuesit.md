# Historiku i testimeve me përdorues

Ky dokument shënon testimin e aplikacionit **Porosia** me persona jashtë ekipit. Udhëzimet për testuesit gjenden te [udhezuesi-i-testuesve.md](udhezuesi-i-testuesve.md).

## Qëllimi i testimit

Të shihet nëse njerëz që nuk kanë punuar në aplikacion mund ta instalojnë atë dhe t'i kryejnë veprimet kryesore si klient dhe si korrier, si dhe të mblidhen gabimet që hasin.

## Mjedisi

| Fusha | Vlera |
|---|---|
| Periudha e testimit | 16–23 dhjetor 2026 |
| Versioni i APK-së | Versioni i parë, i papublikuar në GitHub (numri i versionit: nuk është shënuar) |
| Shpërndarja | APK-ja iu dërgua 5 personave të njohur |
| Pajisjet | Telefona Samsung (Android) |
| Modeli i telefonave | nuk është shënuar |
| Versioni i Android-it | nuk është shënuar |
| Llogaritë | Secili testues krijoi llogari me email personal |

## Testuesit

| ID | Pajisja | Roli |
|---|---|---|
| User 1 | Samsung Android | Klient |
| User 2 | Samsung Android | Klient |
| User 3 | Samsung Android | Klient |
| User 4 | Samsung Android | Klient |
| User 5 | Samsung Android | Korrier |

**Përmbledhje:** 5 testues, prej tyre 4 klientë dhe 1 korrier.

## Funksionalitetet e testuara

Listat tregojnë **çfarë u testua**. Rezultati i secilës pikë për secilin testues veç e veç nuk është shënuar.

### Si klient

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

### Si korrier

- Lista e porosive të disponueshme
- Marrja e një porosie
- Lokacioni dhe adresa e klientit
- Hapja e lokacionit në Google Maps
- Shënimi i porosisë si e dorëzuar

## Gjetjet

| ID | Gjetja | Statusi | Commit-i |
|---|---|---|---|
| G1 | Disa butona kishin ngjyra që dukeshin si të çaktivizuar, edhe pse funksiononin | Rregulluar | nuk është shënuar |
| G2 | Pasi shkruhej numri i telefonit në profil, nuk mund të ndryshohej më | Rregulluar | nuk është shënuar |
| G3 | Adresa u plotësua dhe u shtyp konfirmo, por nuk u ruajt në profil | **E hapur** | — |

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
- **Statusi:** e hapur.

**Hapat e riprodhimit** (të rindërtuar nga përshkrimi dhe nga kodi; hapat e saktë të testuesit nuk janë shënuar):

1. Hyr me një llogari klienti.
2. Shto produkte me vlerë së paku 5.00 € dhe te «Shporta» shtyp «Vazhdo».
3. Te «Përfundo porosinë» zgjidh «Dërgesë» dhe shtyp «Zgjidh adresën në hartë» (ose «Ndrysho lokacionin»).
4. Zgjidh adresën dhe shtyp «Konfirmo».
5. Kthehu dhe hape skedën «Profili».
6. Shiko fushën «Adresa e ruajtur».

**Sjellja e vërejtur:** adresa nuk gjendet te profili.

**Sjellja e pritur:** adresa e konfirmuar ruhet dhe shihet te profili, ose aplikacioni e tregon qartë se si ruhet.

**Shkaqet e mundshme (të paverifikuara në telefon).** Këto u gjetën duke lexuar kodin e tanishëm; asnjëra nuk është vërtetuar si shkak i këtij rasti:

1. «Konfirmo» te harta e vendos adresën vetëm për porosinë aktuale dhe nuk e ruan në profil.
2. «Ruaj si adresë të profilit» (te «Përfundo porosinë») e ruan adresën pas porosisë në fushat `saved_address`, `saved_lat` dhe `saved_lng`. Fusha «Adresa e ruajtur» te «Profili» lexon një fushë tjetër, `default_address`.
3. Butoni «Ruaj ndryshimet» te «Profili» është i çaktivizuar kur emri ose numri i telefonit nuk janë të vlefshëm, edhe nëse ndryshohet vetëm adresa.
4. Më 25 dhjetor, pas këtij testimi, u gjet dhe u rregullua në databazë një gabim që e bllokonte ruajtjen e profilit (migrimi 31). Nuk dihet nëse ky gabim ishte i pranishëm gjatë testimit.

## Përfundimi

- **Gjithsej:** 3 gjetje.
- **Të rregulluara:** 2 (G1, G2).
- **Të hapura:** 1 (G3).

Rregullimet e G1 dhe G2 **nuk janë ritestuar nga përdoruesit**.

## Çfarë nuk u testua ose nuk u shënua

- Testimi i rolit Administrator nga këta persona nuk është raportuar.
- Rezultati i çdo funksionaliteti për secilin testues veç e veç.
- Data e testimit për secilin testues.
- Numri i versionit dhe commit-i i APK-së.
- Modeli i telefonave dhe versioni i Android-it.
- Komentet dhe vlerësimet e testuesve.
- Testimi në iPhone nga persona jashtë ekipit.
