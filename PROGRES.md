# PROGRES: Porosia, 1–29 dhjetor 2026

Aplikacion mobil për porositjen e ushqimit nga një restorant lokal (Skenderaj / Mitrovicë), me tri role: klient, administrator dhe korrier. Ekipi: Artiola Qollaku dhe Enis Hetemi.

## 1. Përmbledhje

| Treguesi | Vlera |
|---|---|
| Periudha e analizuar | 1–29 dhjetor 2026 (commit-i i parë i periudhës: 9 dhjetor) |
| Commit-a në `master` | 214: 141 me ndryshime dhe 73 merge |
| Sipas autorit (pa merge) | Artiola 118, Enis 23 |
| Kontrollet më 29 dhjetor | `typecheck` dhe `lint` kaluan; `npm test`: 163/163 në 13 skedarë |

Gjendja e `master` te `b4ba41a` (PR #95). Commit-at e degëve të pabashkuara nuk janë numëruar.

**Si lexohet gjendja**

| Shenja | Kuptimi |
|---|---|
| ✅ | E provuar në telefon, sipas shënimeve të ekipit (`docs/testuesit.md`, `docs/PLANI.md`) |
| 🧪 | E zbatuar në kod, por pa shënim prove në telefon |
| ⏳ | Pret një hap manual (SQL, Dashboard) ose gjendja në live nuk dihet |
| ⚠️ | Ka problem ose kufizim të njohur |

Për këtë dokument u lexuan historiku, ndryshimet dhe kodi dhe u ekzekutuan kontrollet e mësipërme. Aplikacioni nuk u provua në telefon gjatë përgatitjes së tij.

### Ecuria sipas javëve

| Javët | Commit-a (pa merge) | Puna kryesore |
|---|---|---|
| 9–14 dhjetor | 24 | Menyja nga Supabase, shporta, checkout, korrieri, paneli i adminit, tema, autentikimi |
| 15–21 dhjetor | 30 | Korrierët, profilet, fotot, privatësia, build-et EAS, lokacioni dhe harta |
| 22–29 dhjetor | 87 | Njoftimet, siguria, gabimet, testet dhe CI, ridizajni, APK beta, puna pa internet |

## 2. Funksionalitetet

### Klienti

| Funksionaliteti | Datat | Gjendja |
|---|---|---|
| Shfletimi i menysë pa llogari; hyrja kërkohet vetëm për të porositur | 9, 26 dhj. | 🧪 |
| Menyja nga databaza, me kategori, kërkim dhe foto | 9–15 dhj. | ✅ |
| Ofertat e ditës (skeda «Ofertat», çmimi i zbritur, përqindja) | 14 dhj. | ✅ |
| Detaji i produktit me sasi dhe shënim | 13 dhj. | ✅ |
| Shporta e ruajtur në telefon | 11–24 dhj. | ✅ |
| Porosi me dërgesë ose marrje në lokal, pagesë me para në dorë | 13 dhj. | ✅ |
| Zgjedhja e adresës në hartë me kërkim | 21, 24 dhj. | ✅ |
| Lista, historiku dhe detaji i porosive me ecurinë e statusit | 14, 26 dhj. | ✅ |
| Anulimi i porosisë «Në pritje» | 14, 23 dhj. | ✅ |
| Gjurmimi i korrierit në hartë me kohë të përafërt | 22 dhj. | ✅ |
| Njoftimet për statusin e porosisë | 22 dhj. | ✅ |
| Regjistrimi dhe hyrja me email | 13 dhj. | ✅ |
| Rikuperimi i fjalëkalimit me kod nga email-i | 13, 24 dhj. | ✅ |
| Ndryshimi i të dhënave të profilit | 17 dhj. | ✅ |
| Fshirja e llogarisë dhe politika e privatësisë | 17–25 dhj. | ✅ |

### Administratori

| Funksionaliteti | Datat | Gjendja |
|---|---|---|
| Paneli me numrat e porosive dhe hapja/mbyllja e restorantit | 14 dhj. | ✅ |
| Lista e porosive me skeda dhe rifreskim live | 14 dhj. | ✅ |
| Ndryshimi i statusit: pranim, gati, dorëzim në lokal, anulim | 14 dhj. | ✅ |
| Detaji i porosisë i përditësuar live, me telefonim të klientit | 14, 24 dhj. | ✅ |
| Lirimi i porosisë nga korrieri | 23 dhj. | ✅ |
| Shtimi dhe ndryshimi i produkteve (kategori, oferta, foto me URL) | 14, 24 dhj. | ✅ për foton; pjesa tjetër pa shënim të veçantë prove |
| Fshirja e produkteve, kërkimi dhe filtrimi | 14, 16 dhj. | 🧪 |
| Shtimi, ndryshimi dhe heqja e korrierëve | 15–17 dhj. | 🧪 |
| Ndryshimi i të dhënave të restorantit | 17 dhj. | 🧪 |
| Nisja e përgatitjes direkt nga paneli dhe lista; numrat te skedat | 26 dhj. | 🧪 (në beta.2, pa provë të shënuar veçmas) |

### Korrieri

| Funksionaliteti | Datat | Gjendja |
|---|---|---|
| Lista e porosive të lira dhe marrja e një porosie | 10, 15 dhj. | ✅ |
| Statuset «Në rrugë» dhe «E dorëzuar» | 10, 15 dhj. | ✅ |
| Adresa e klientit dhe hapja në Google Maps | 21 dhj. | ✅ |
| Dërgimi i pozicionit gjatë dërgesës (vetëm me aplikacionin hapur) | 21, 25 dhj. | ✅ |
| Skedat «Porositë» dhe «Profili» | 26 dhj. | 🧪 |

## 3. Frontend dhe UI/UX

### Bazat (13–19 dhjetor)
- Sistemi i dizajnit «Porosia»: tema e çelët dhe e errët, ngjyrat, hapësirat, logoja dhe komponentët e përbashkët (13 dhj.).
- Pesë skeda për klientin, header dhe tab bar kompakt (13, 17 dhj.).
- Trajtimi i tastierës dhe safe area; fushat e prekjes 44 px (15–17 dhj.).
- Shiriti «Pa lidhje interneti», gjendjet bosh dhe gabim të unifikuara (15 dhj.).
- Butonat destruktivë më të dallueshëm dhe shigjeta e kthimit e qëndrueshme (23 dhj.).

### Ridizajni në 8 faza (26 dhjetor)
| Faza | Përmbajtja |
|---|---|
| 1 | Ngjyrat dhe kontrasti (me test automatik), butonat, fushat, `StateView`, formati i çmimit |
| 2 | Menyja, ofertat dhe detaji; baneri, `Skeleton`, njoftimi «u shtua në shportë», ilustrimet, dritarja «kërkohet hyrja» |
| 3 | Shporta dhe checkout-i, me përzgjedhës dërgesë/marrje |
| 4 | Hyrja, regjistrimi, rikuperimi dhe profilet |
| 5 | Porositë, gjurmimi, zgjedhja e lokacionit dhe njoftimet |
| 6 | Ekranet e korrierit |
| 7 | Ekranet e adminit |
| 8 | Gjendjet e hapjes, «Zvogëlo lëvizjen», rolet për lexuesin e ekranit |

Gjendja: 🧪 dhe pjesërisht ✅. Në Samsung A54 me `v1.0.0-beta.2` ekipi provoi porosinë e plotë. **Nuk janë kontrolluar** të dy temat në disa madhësi ekrani, teksti i zmadhuar dhe VoiceOver/TalkBack.

### Ndryshimet e 29 dhjetorit (🧪)
- Logo e re: ikona e aplikacionit, ikona adaptive dhe monokrome për Android, splash dhe logo për temën e errët, ikona e njoftimeve.
- Baneri i ofertave i shfaq të gjitha ofertat, ndërrohet vetë çdo 3 sekonda dhe rrëshqitet me gisht.
- Butoni «Shfaq më shumë» te porositë e klientit dhe te të përfunduarat e adminit.
- Telefoni u bë i detyrueshëm në regjistrim (serveri e validon edhe te porosia).
- Rregullime pamjeje: shiriti i statusit sipas temës, logoja te hyrja dhe regjistrimi, email-i i gjatë te karta e llogarisë.

## 4. Backend dhe Supabase

- **RPC:** krijimi i porosisë me idempotencë dhe çmime të llogaritura në server, statuset e adminit, marrja dhe dërgesa e korrierit, anulimi, lirimi, menaxhimi i rolit dhe i profilit të korrierit, regjistrimi i token-it push, fshirja e llogarisë.
- **Realtime** për porositë, pozicionin e korrierit dhe njoftimet, me kontroll periodik si rezervë.
- **Edge Function `send-push`:** dërgon njoftimet te Expo Push, e mbrojtur me sekret (22 dhj.); 24 dhjetor iu shtua regjistrimi i shkaqeve të gabimit.
- **Kujtesat me `pg_cron`** për porosi të vonuara dhe pastrim ditor i njoftimeve (22 dhj.).
- **Shtresa e të dhënave (`src/lib`):** mesazhe gabimi në shqip, afat 9 sekonda për çdo kërkesë dhe përgjigje, mbrojtje nga prekja e dyfishtë.

## 5. Databaza, autentikimi dhe siguria

### Migrimet SQL (33)

| Nr. | Data | Përmbajtja |
|---|---|---|
| 1–8 | 9 dhj. | Profilet, produktet, ofertat, roli admin, porositë, RLS, `create_order` |
| 9–11 | 10–15 dhj. | Korrieri dhe statuset, marrja në lokal, cilësimet e restorantit, telefoni |
| 12–13 | 21 dhj. | Koordinatat dhe `create_order` me lokacion |
| 14–16 | 22 dhj. | `push_tokens`, `notifications`, trigger-at, kujtesat |
| 17–21 | 15–17 dhj. | Rolet, porositë e lira, profili i korrierit, restoranti, fshirja e llogarisë |
| 22–26 | 23 dhj. | Çmimet në cent, rregullim trigger-i, mbyllja e shkrimit direkt, anulimi, lirimi |
| 27–29 | 24 dhj. | Token-i i pajisjes, kufijtë e porosive, privatësia e korrierit dhe fshirja |
| 30–31 | 25 dhj. | Lejet e gjurmimit, politika e profilit |
| 32 | 29 dhj. | Më së shumti 50 njoftime për përdorues |
| 33 | 29 dhj. | Dërgesa me adresë të shkruar, pa pikë në hartë |

Migrimet 1–33 janë ekzekutuar në databazën live (1–31 më 25 dhjetor; 32 dhe 33 të konfirmuara nga pronari më 29 dhjetor).

### Autentikimi
- Supabase Auth me email dhe fjalëkalim, pa konfirmim email-i; ruajtja e sesionit e sigurt për SSR (11 dhj.).
- Ridrejtimi sipas rolit dhe mbrojtja e rrugëve të adminit dhe korrierit.
- Kodi i rikuperimit pranon 6–10 shifra; email-et dërgohen me SMTP të vetin (✅).
- Gjatë daljes fshihen token-i push, shporta dhe kopja lokale e profilit.

### Siguria dhe privatësia
- RLS në të gjitha tabelat; porositë ndryshohen vetëm përmes RPC (23 dhj.).
- Kufijtë: 3 porosi «Në pritje», emri deri 100 dhe adresa e udhëzimet deri 300 karaktere (✅).
- Korrieri i sheh të dhënat e klientit vetëm gjatë dërgesës dhe 24 orë pas saj (✅).
- Llogaria nuk fshihet me porosi të hapur; administratori i fundit nuk fshihet (✅).
- Kontrolli i sigurisë në live, vetëm-lexim (`kontrolli_sigurise.sql`): kaloi më 25 dhjetor.
- Vetëm çelësi publik në aplikacion; çelësi Android i Google-it u kufizua me paketë dhe SHA-1.

## 6. Porositë, lokacioni, harta dhe njoftimet

Funksionalitetet bazë janë te seksioni 2. Këtu janë përmirësimet.

### Porositë
- Çelësi i tentativës ruhet edhe pas rinisjes; pas ndërprerjes kontrollohet nëse porosia u regjistrua (24 dhj.).
- Çmimet dhe disponueshmëria rifreskohen para konfirmimit (24 dhj.).
- Gjendja hapur/mbyllur rifreskohet vetë (24 dhj.).
- «Porositë e mia» filtron sipas përdoruesit, edhe për adminin (24 dhj.).

### Lokacioni dhe harta
- MapLibre në WebView me Geoapify, kufiri i Kosovës, kërkim dhe adresë nga pika (21 dhj.).
- Adresa e vjetër nuk e mbishkruan të renë; afat për Geoapify; mesazhe të sakta; shenjat mbeten pas kthimit të internetit (24 dhj., ✅ pjesërisht: pa provë për leje të refuzuar dhe GPS të fikur në atë detyrë).
- Adresa me shkrim krahas pikës së hartës (rruga, kati), e shfaqur e para për korrierin (29 dhj., 🧪).
- ⚠️ Porosia vetëm me adresë të shkruar (29 dhj., migrimi 33): sipas kodit, për të **nuk ka gjurmim për klientin**, korrieri nuk ka butonin «Google Maps» dhe adresa nuk ruhet në profil.

### Njoftimet
- Lista, zilja me numër, njoftimi brenda aplikacionit dhe cilësimet e push-it (22 dhj.).
- Prekja e kujtesës hap porosinë ose panelin përkatës (24 dhj., ✅ nga lista dhe njoftimi brenda aplikacionit; push-i me aplikacion të mbyllur nuk u provua në atë detyrë).
- ✅ **Push jashtë aplikacionit (A15):** rregullimi u bë më 24 dhjetor; më 29 dhjetor Artiola konfirmoi në Android se njoftimet vijnë jashtë aplikacionit, me logon e Porosia.

## 7. Gabimet e rregulluara

| Data | Problemi | Rregullimi | Commit | Gjendja |
|---|---|---|---|---|
| 15–17 dhj. | Tastiera mbulonte fushat (iOS dhe Android) | Ekrane që përshtaten me tastierën | `f613406`, `27df39f` | 🧪 |
| pas 16 dhj. | Butona që dukeshin të çaktivizuar (G1); telefoni i profilit nuk ndryshohej (G2) | Të rregulluara, sipas ditarit të testimit | nuk është shënuar | 🧪 pa ritestim nga testuesit |
| 23 dhj. | Gabime të paqarta te porosia; trigger-i i njoftimit prishte krijimin | Mesazhe nga `create_order`, `price_cents`, trigger i rregulluar | `b592c5c` | 🧪 |
| 23 dhj. | Klienti nuk mund ta anulonte porosinë | Hiqet trigger-i bllokues (migrimi 25) | `5e9a568` | ✅ |
| 23 dhj. | Porositë ngeceshin te korrieri | Lirimi nga admini; korrieri me dërgesë nuk humb rolin | `5e9a568` | ✅ |
| 23 dhj. | Rifreskimi i sesionit mbyllte ekranet dhe ndalte GPS-in | Profili rifreskohet pa i çmontuar ekranet | `5e9a568` | ✅ për profilin; rifreskimi pas rreth 1 ore nuk është provuar |
| 24 dhj. | Token-i push mbetej te llogaria e vjetër | RPC `register_push_token` (migrimi 27) | `cd57df9` | ✅ |
| 24 dhj. | Gabime në anglisht, rrëzim ekrani, ngarkim pa fund | Mesazhe shqip, ErrorBoundary, «nuk u gjet», afat i plotë | `67628b7` | ✅ për gabimet; 🧪 për afatin dhe prekjen e dyfishtë (A17) |
| 24 dhj. | Shporta: kufiri 20, humbja e shënimit, të dhëna të dëmtuara | Kufizim, ruajtje, pastrim, zbrazje në dalje | `79d274a` | ✅ |
| 24 dhj. | Detaji i adminit nuk përditësohej live | Realtime dhe kontroll periodik | `9741371` | ✅ |
| 24 dhj. | Hapësirë boshe mbi tab-et | Rregullim i paraqitjes | `9ddde1f` | 🧪 |
| 24 dhj. | Android 13+: leja e njoftimeve lexohej si e refuzuar; token-i nuk rikërkohej | Rrjedhë e re e regjistrimit | `6dc8f9f` | ✅ |
| 24 dhj. | Foto të gabuara te disa produkte | URL-ja e adminit ka përparësi; vend-mbajtës | `e3f93b1` | ✅ |
| 25 dhj. | Gjurmimi i korrierit nuk punonte në live | Lejet dhe politikat (migrimi 30) | `89a3725` | ✅ test integrimi |
| 25 dhj. | Profili nuk ruhej (politikë rekursive) | Migrimi 31 | `89a3725` | ✅ test integrimi |
| 25 dhj. | Ekranet e porosive zbrazeshin pa internet (E3) | Të dhënat e fundit mbeten, me shirit dhe kontroll periodik | `271137d`, `81dfb3d` | 🧪 (plani e mban ende të hapur) |
| 26 dhj. | Tastiera mbulonte fjalëkalimin (G4) | Lartësia e header-it llogaritet | `7452bdd` | 🧪 |
| 26 dhj. | Adresa nga harta nuk shihej te profili (G3) | Rresht i ri te profili | `fad3e30` | 🧪 |
| 29 dhj. | Ikona e njoftimeve dhe logoja në Android | `largeIcon` dhe ikonë e re | `c0fdb5b` | ✅ |
| 29 dhj. | Gjurmimi nuk rifillonte pas dhënies së lejes te Cilësimet | Kontroll kur aplikacioni kthehet në plan të parë | `160e98c` | 🧪 |
| 29 dhj. | Pa internet, pas rihapjes dilte vetëm «Profili nuk u lexua» | Profili, menyja dhe orari ruhen në telefon | `abb214f` | 🧪 pa ritestim |

Pa internet pas rihapjes: menyja, ofertat, produkti, shporta dhe profili (vetëm lexim) hapen nga kopja lokale. Porosia, ruajtja e ndryshimeve dhe historiku kërkojnë internet.

## 8. Performanca

- Fotot u konvertuan në WebP me miniatura dhe cache; u shtua skripti `optimize:assets` (19 dhj.).
- Optimizim i listave në Android te menyja dhe ofertat (19 dhj.).
- Porositë ngarkohen me faqe nga 30 (29 dhj., 🧪).
- Maksimumi 50 njoftime për përdorues (29 dhj., migrimi 32).

Nuk ka matje të performancës para dhe pas.

## 9. Ndryshime të tjera

### Cilësia dhe testimi
- Jest dhe GitHub Actions (`typecheck`, `lint`, `test`) që nga 24 dhjetori; CI e fundit në `master` kaloi.
- Testet mbulojnë statuset, telefonin, lokacionin, çmimet, produktet, shportën, çelësin e tentativës, ridrejtimet dhe kontrastin.
- Test integrimi me porosi reale: kaloi më 25 dhjetor. Një rezultat 17/17 i 26 dhjetorit gjendet vetëm në degën e pabashkuar `artiola/ui-faza8-gjendjet`.
- 14 testues me APK në telefona Samsung: 4 gjetje (G1–G4) dhe 4 sugjerime (UI/UX, logoja e re, adresa me shkrim, paneli i korrierit).
- 29 dhjetor, APK nga `3b4e6c5`: leja e refuzuar dhe fushat e gabuara kaluan; pa internet me aplikacion të hapur kaloi; pas rihapjes dështoi (rregulluar më pas).

### Build dhe publikim
- EAS për Android (APK/AAB) dhe variablat e mjedisit (19 dhj.); `google-services.json` (22 dhj.); Expo 58.1.5 (24 dhj.).
- Release `v1.0.0-beta.1` (24 dhj.), `v1.0.0-beta.2` (26 dhj.), `v1.0.0-beta.3` (29 dhj., nga `b4ba41a`) dhe `v1.0.0-beta.4` (30 dhj., nga `2a2b778`).
- Politika e privatësisë shqip dhe anglisht në GitHub Pages (19–26 dhj.).
- Materialet për Google Play: tekstet, ikona 512×512 dhe grafika 1024×500 (25 dhj.).

### Pastrimi dhe dokumentimi
- Hiqen kodi i vdekur, rrugët e vjetra dhe skedarët e template-it; SQL riorganizohet me emra të qartë (23 dhj.).
- Databaza ndërtohet nga zero: migrimet 1–31 dhe seed-i u provuan në Postgres lokal, pa `pg_cron` (25 dhj.).
- `README.md`, `AGENTS.md`, `CLAUDE.md`, plani deri në Demo Day, udhëzuesi i testuesve.
- Dokumenti dhe pamjet e ridizajnit u hoqën nga repo pas zbatimit (26 dhj.).

## 10. Çfarë mbetet

### Pas APK-së `v1.0.0-beta.4`
1. APK-ja `v1.0.0-beta.4` është publikuar (30 dhj.); ekipi e provoi në telefon dhe të gjitha funksionojnë (`docs/testuesit.md`).
2. Prova në telefon e gjithçkaje me 🧪, sidomos porosia vetëm me adresë dhe hapja pa internet.

### Probleme dhe kufizime të hapura (⚠️)
- Lista e korrierëve lexon `profiles` drejtpërdrejt, jo përmes `list_couriers()`.
- GPS punon vetëm me aplikacionin hapur; kur korrieri hap Google Maps, gjurmimi ndalet.
- Pamjet e ekranit për Play mungojnë. Ikona dhe grafika te `assets/store/` u rigjeneruan me logon e re më 29 dhjetor.
- Emri, adresa, telefoni dhe orari i restorantit te konfigurimi janë të përkohshëm.

### Ende të pakryera
- Llogaria dhe publikimi në Google Play (A8).
- APK finale dhe tag-u `demo-day` (A9).
- Prova një javë me restorant të vërtetë (A12).
- Video, përgatitja e mbrojtjes dhe detyrat përkatëse (A14, E10).
- Instalimi dhe prova në telefonin e një ekipi tjetër.

