# Plani deri në Demo Day

**Statusi:** i aprovuar nga Artiola

Burimet: [faqja e profesorit](https://p.agonbajgora.com/s/mob23/#ekipet) (gjendja e 23 dhjetorit, 13:10), auditimi i kodit dhe provat e ekipit te [testuesit.md](testuesit.md).

## Përmbledhja

| | Gjithsej | Kryer | Mbeten |
|---|---|---|---|
| Artiola | 17 | 11 | 6 |
| Enisi | 10 | 4 | 6 |
| **Gjithsej** | **27** | **15** | **12** |

Një detyrë shënohet e kryer vetëm kur plotësohen kriteret e pranimit, është testuar, dhe janë plotësuar «Commit/PR» dhe «Si u testua». Atëherë përditësohet edhe kjo tabelë.

## 1. Ku jemi

### Fazat 1 dhe 2: të verifikuara në kod

| Çfarë | Dëshmia në `master` | Prova |
|---|---|---|
| Klienti e anulon porosinë `pending` | migrimi 25 | Telefon |
| Profili rifreskohet pa i mbyllur ekranet | `profile-context.tsx`, `useCourierTracking.ts` | Telefon, me ruajtjen e profilit. **Rifreskimi pas rreth 1 ore nuk është provuar** |
| Admini e liron porosinë nga korrieri | migrimi 26, `(admin)/order/[id].tsx` | Telefon |
| Token-i push kalon te llogaria e kyçur | migrimi 27, `token-pajisje.ts` | Databaza po; **telefoni nuk regjistron token, shih A15** |
| Hapur/mbyllur rifreskohet vetë | `restaurant-settings-context.tsx` | Expo Go |
| Çmimet kontrollohen para konfirmimit | `krahasimi-shportes.ts`, `checkout.tsx` | Expo Go |
| Porosia nuk dyfishohet pas ndërprerjes | `tentativa-porosise.ts`, `checkout.tsx` | Logjika lokalisht; Expo Go sipas ekipit |
| «Porositë e mia» filtron sipas përdoruesit | `orders.ts` | Expo Go |

Migrimet 25–27 janë ekzekutuar në databazën live sipas rezultateve që dha pronarja. APK-ja është te Release `v1.0.0-beta.1`.

### Çfarë mbetet

- **Rrjedhat:** shporta, zgjedhja e adresës, kujtesat, detaji i porosisë te admini.
- **Gabimet:** disa mesazhe dalin në anglisht, mungon mbrojtja nga rrëzimi i ekranit, disa ekrane nuk tregojnë gjendjen pa internet.
- **Siguria:** porosi pa kufi, korrieri i sheh të dhënat e klientit pa afat.
- **Mungojnë:** testet automatike, CI, 5 përdoruesit, restoranti, Play Store, videoja.

## 2. Pikat e profesorit

| Kodi | Pika |
|---|---|
| K1 | Instalohet dhe punon: APK në telefon të pastër, rrjedha e plotë |
| K2 | 5 përdorues të vërtetë, ditari dhe 3 rregullime me commit |
| K3 | Nuk rrëzohet: pa internet, leje e refuzuar, fusha bosh |
| K4 | Gati për dyqan: privatësia, ikona, pamjet, përshkrimi, build-i në Play |
| K5 | README, video 2-minutëshe, secili shpjegon dhe ndryshon live |
| H1 | Hapni repo-n |
| H2 | APK nga EAS me një porosi të plotë |
| H3 | Faqja publike e privatësisë dhe 5 përdorues me ditar |
| T1 | Privatësia hapet pa llogari |
| T2 | APK dhe porosi e vërtetë nga klienti te korrieri |
| T3 | Një restorant e përdor panelin një javë; shkruani sa porosi hynë |
| R1 | Porosia klient → restorant → korrier: «pjesërisht» |
| R2 | Korrieri me GPS dhe njoftimet: «pjesërisht» |
| R3 | Privatësia dhe README: «pjesërisht» |
| R4 | Restorant i vërtetë: «mungon» |
| R5 | Teste: «asnjë» |

## 3. Radha e punës

Detyrat kryhen sipas kësaj radhe, sa më herët. Brenda një grupi, e para ka përparësi.

| Grupi | Artiola | Enisi | Çfarë e hap grupin tjetër |
|---|---|---|---|
| 1. Fillojnë menjëherë | A1, A17, A16, A8 (hapja e llogarisë), A12 (kontakti), A2, A3 | E1, E2, E4, E8 | A1 i hap rrugë E3 dhe A4 |
| 2. Para APK-së RC | A15, A4, A6 | E3 | Kur bashkohen A1–A4, A6, A15–A17 dhe E1–E3, ndërtohet RC (A9) |
| 3. Me APK-në RC | A9 (RC), A12 (prova), A5, A10, A11 | E5, E6 | Gjetjet e përdoruesve i hapin rrugë A13 dhe E9 |
| 4. Dyqani dhe rregullimet | A13, A7, A8 (ngarkimi) | E9, E7 | Kur mbaron kodi, ndërtohet APK-ja finale |
| 5. Finalja | A9 (finalja), A14 | E10 | — |

## 4. Detyrat e Artiolës

### A1: Gabimet e qarta dhe mbrojtja nga rrëzimi
- [x] **E kryer**
- **Përshkrimi:** çdo gabim i Supabase-it ose i rrjetit del në shqip, edhe «Aborted» pas 9 sekondash. Teksti teknik nuk i shfaqet përdoruesit. Një gabim i papritur tregon ekran me «Provo përsëri». Nëse mungojnë variablat e mjedisit, del mesazh i qartë. `getOrder` dhe `getCourierOrderDetail` kthejnë `notFound: true` kur porosia nuk ekziston ose nuk lejohet më, që E3 ta dallojë nga gabimi i rrjetit.
- **Përgjegjësi:** Artiola
- **Profesori:** K3 · **Madhësia:** M (2) · **Varësitë:** asnjë
- **Skedarët:** `src/lib/supabase-errors.ts`, `src/lib/orders.ts`, `src/lib/courier.ts`, `src/auth/hyrja.ts`, `src/lib/supabase.ts`, `src/app/_layout.tsx`
- **Pranimi:** asnjë mesazh në anglisht ose me emra skedarësh SQL; gabimi i papritur nuk e mbyll aplikacionin.
- **Testimi:** Airplane Mode gjatë hyrjes, porosisë dhe anulimit; një gabim i qëllimshëm vetëm gjatë zhvillimit.
- **Commit/PR:** [#52](https://github.com/Artiola0406/aplikacioni-im/pull/52)
- **Si u testua:** Artiola e testoi në telefon: Airplane Mode gjatë hyrjes, porosisë dhe anulimit dha mesazhe shqip; gabimi i qëllimshëm gjatë zhvillimit tregoi ekranin me «Provo përsëri» pa e mbyllur aplikacionin

### A2: Shporta
- [x] **E kryer**
- **Përshkrimi:** butoni «+» ndalet te 20; shënimi nuk fshihet kur produkti shtohet përsëri pa shënim; shporta e dëmtuar pastrohet në vend që ta bllokojë aplikacionin; shporta zbrazet në dalje, siç thotë politika e privatësisë.
- **Përgjegjësi:** Artiola
- **Profesori:** K1, K3, R1, R3 · **Madhësia:** M (2) · **Varësitë:** asnjë
- **Skedarët:** `src/context/cart-context.tsx`, `src/app/artikull/[id].tsx`
- **Pranimi:** sasia nuk e kalon 20 nga asnjë ekran; pas daljes shporta është bosh; vizitori që hyn në llogari e ruan shportën.
- **Testimi:** telefon: 25 prekje mbi «+», rishtim me shënim, dalje/hyrje, vizitor → hyrje → checkout.
- **Commit/PR:** `79d274a` (direkt në master)
- **Si u testua:** prova lokale; Artiola e testoi në telefon dhe gjithçka punoi

### A3: Detaji i porosisë te admini, live
- [x] **E kryer**
- **Përshkrimi:** ekrani përditësohet kur korrieri e merr, niset ose dorëzon, dhe kur klienti anulon. Çmimet në formatin `5.00 €`.
- **Përgjegjësi:** Artiola
- **Profesori:** K1, R1 · **Madhësia:** S (1) · **Varësitë:** asnjë
- **Skedarët:** `src/app/(admin)/order/[id].tsx`
- **Pranimi:** statusi ndryshon pa dalë nga ekrani; pa Realtime punon kontrolli periodik; kanali mbyllet në dalje.
- **Testimi:** dy pajisje, admini e mban porosinë hapur gjatë gjithë dërgesës.
- **Commit/PR:** [#53](https://github.com/Artiola0406/aplikacioni-im/pull/53)
- **Si u testua:** telefon me dy pajisje: anulimi nga klienti, marrja, nisja, dorëzimi dhe rasti pa internet punuan; kontrolli periodik me Realtime të fikur nuk u provua veçmas

### A4: Kufijtë e porosive (migrimi 28)
- [x] **E kryer**
- **Përshkrimi:** më së shumti 3 porosi `pending` njëkohësisht për përdorues, dhe kufi gjatësie për emrin, adresën dhe udhëzimet. Bëhet me trigger para INSERT-it, pa e rishkruar `create_order`.
- **Përgjegjësi:** Artiola
- **Profesori:** K3, R1 · **Madhësia:** M (2) · **Varësitë:** A1
- **Skedarët:** `supabase/migrations/` (i ri), `supabase/README.md`, `src/app/checkout.tsx`, `src/lib/orders.ts`
- **Pranimi:** porosia e katërt `pending` refuzohet me mesazh të qartë; pas anulimit ose pranimit lejohet përsëri.
- **Testimi:** në Postgres lokal, pastaj në telefon. **Pronarja e ekzekuton SQL-në me dorë.**
- **Commit/PR:** [#61](https://github.com/Artiola0406/aplikacioni-im/pull/61)
- **Si u testua:** `typecheck` dhe `lint`; Claude Code e provoi migrimin në Postgres lokal (PGlite, 15 prova, pa porosi të njëkohshme); Artiola e ekzekutoi SQL-në në Supabase me rezultatin e pritur dhe e provoi në telefon: të gjitha kaluan

### A5: Privatësia në databazë (migrimi 29)
- [x] **E kryer**
- **Përshkrimi:** korrieri i sheh të dhënat e klientit vetëm gjatë dërgesës dhe deri 24 orë pas saj. Klienti me porosi në përgatitje ose në rrugë nuk e fshin dot llogarinë derisa të përfundojë. Administratori i fundit nuk mund të fshihet.
- **Përgjegjësi:** Artiola
- **Profesori:** K4, R3 · **Madhësia:** M (2) · **Varësitë:** A4
- **Skedarët:** `supabase/migrations/` (i ri), `supabase/README.md`, `src/auth/hyrja.ts`
- **Pranimi:** leximi i një porosie të vjetër nga korrieri kthen zero rreshta; çdo refuzim ka mesazh shqip.
- **Testimi:** Postgres lokal me tre rolet, pastaj telefon. **Pronarja e ekzekuton SQL-në me dorë.**
- **Commit/PR:** [#62](https://github.com/Artiola0406/aplikacioni-im/pull/62)
- **Si u testua:** `typecheck` dhe `lint`; Claude Code provoi migrimin në Postgres lokal (PGlite, tre rolet, tabela të thjeshtuara); Artiola e ekzekutoi SQL-në në Supabase me rezultatin e pritur dhe e provoi në iPhone: të gjitha kaluan

### A6: Kontrolli i sigurisë në databazën live
- [x] **E kryer**
- **Përshkrimi:** një pyetje vetëm-lexim për RLS, lejet, politikat, funksionet dhe webhook-un. Testi i integrimit zgjerohet me lirimin e porosisë dhe pastron porositë që krijon. Kontrollohen kufijtë e çelësit Geoapify dhe kufizimi i çelësit Android te Google Cloud.
- **Përgjegjësi:** Artiola
- **Profesori:** K1, R5 · **Madhësia:** M (2) · **Varësitë:** A4 për kufirin e porosive
- **Skedarët:** `supabase/queries/kontrolli_sigurise.sql` (i ri), `scripts/test-porosi-integration.mjs`
- **Pranimi:** RLS aktiv në 8 tabelat; `anon` nuk ekzekuton RPC që ndryshojnë të dhëna; testi kalon i tëri.
- **Testimi:** pronarja ekzekuton pyetjen; testi niset vetëm me lejen e saj, sepse krijon porosi reale dhe e mbyll shkurt restorantin.
- **Commit/PR:** PR #66
- **Si u testua:** pronarja ekzekutoi pyetjen e sigurisë pa asnjë `false`; testi i integrimit kaloi i tëri, edhe me klientin e dytë (25 dhjetor). Testi gjeti dy defekte, të rregulluara me migrimet 30 (gjurmimi i korrierit) dhe 31 (ruajtja e profilit). Geoapify: 78 kredite në 30 ditë, kufiri 3000 në ditë. Te çelësi Android u shtuan paketa dhe SHA-1; njoftimet me këtë kufizim provohen te A15.

### A7: Databaza ndërtohet nga zero
- [x] **E kryer**
- **Përshkrimi:** migrimi 10 dështon pa kolonën `phone`, migrimi 17 pa heqjen e `set_user_role`, dhe seed-i kërkon `pronari_id`. Shtohen vetëm rreshtat që mungojnë. **Prek migrime të vjetra: kërkon miratim të veçantë; nuk riekzekutohen në live.**
- **Përgjegjësi:** Artiola
- **Profesori:** K5, R3 · **Madhësia:** S (1) · **Varësitë:** A5
- **Skedarët:** `supabase/migrations/porosite_dhe_restoranti_zgjerimi.sql`, `supabase/migrations/rolet_e_perdoruesve.sql`, `supabase/seed/menyja_fillestare.sql`, `supabase/README.md`
- **Pranimi:** të gjitha migrimet dhe seed-i kalojnë me radhë në një Postgres bosh.
- **Testimi:** Postgres lokal. `pg_cron` nuk mund të provohet aty.
- **Commit/PR:** [#67](https://github.com/Artiola0406/aplikacioni-im/pull/67)
- **Si u testua:** Claude Code ekzekutoi migrimet 1–31 dhe seed-in me radhë në një Postgres bosh (PGlite, pjesët e Supabase-it të imituara); `pg_cron` nuk u provua; CI kaloi

### A8: Google Play Console
- [ ] **E kryer**
- **Përshkrimi:** llogaria (pagesë dhe verifikim identiteti), aplikacioni, Data safety, mosha, qasja me llogari testuese, linku i privatësisë dhe i fshirjes, AAB-ja në testim të brendshëm. Miratimi i publikimit nuk kërkohet.
- **Përgjegjësi:** Artiola
- **Profesori:** K4 · **Madhësia:** L (3) · **Varësitë:** hapja: asnjë, fillon menjëherë; ngarkimi: E6, E7, A9
- **Skedarët:** asnjë në repo; pamja e ekranit te `docs/play-store.md` (e shton Enisi)
- **Pranimi:** build-i duket në testim të brendshëm dhe instalohet nga linku i testimit.
- **Testimi:** instalim nga Play në një telefon Android.
- **Rreziku:** verifikimi mund të vonohet. Plani rezervë: AAB-ja, listing-u i plotë dhe pamja e verifikimit në pritje.
- **Commit/PR:** —
- **Si u testua:** —

### A9: Build-et dhe Release-t
- [ ] **E kryer**
- **Përshkrimi:** APK `rc`, pastaj AAB për Play, APK finale dhe tag-u `demo-day`. Çdo Release përditëson linkun në README.
- **Përgjegjësi:** Artiola
- **Profesori:** K1, H2, T2 · **Madhësia:** M (2) · **Varësitë:** RC: A1–A4, A6, A15–A17, E1–E3; AAB: E6, E7; finalja: të gjitha detyrat e kodit
- **Skedarët:** `README.md` (vetëm linku, pas E7), `app.json` (versioni)
- **Pranimi:** instalohet në telefon të pastër dhe kryen porosinë e plotë; SHA i Release-it përputhet me build-in.
- **Testimi:** lista e seksionit 7, në telefonin e një ekipi tjetër.
- **Commit/PR:** —
- **Si u testua:** —

### A10: Llogaria te korrieri dhe admini
- [x] **E kryer**
- **Përshkrimi:** korrieri dhe admini kanë «Fshi llogarinë» dhe «Politika e privatësisë» në profilin e tyre. Play kërkon që fshirja të jetë e arritshme në aplikacion.
- **Përgjegjësi:** Artiola
- **Profesori:** K4, R3 · **Madhësia:** S (1) · **Varësitë:** A5
- **Skedarët:** `src/app/(courier)/profile.tsx`, `src/app/(admin)/(panel)/profile.tsx`
- **Pranimi:** korrieri me dërgesë aktive merr mesazhin e duhur; pas fshirjes kalon te menyja.
- **Testimi:** telefon, me llogari prove.
- **Commit/PR:** [#70](https://github.com/Artiola0406/aplikacioni-im/pull/70)
- **Si u testua:** `typecheck`, `lint` dhe `test`; Artiola e provoi në telefon me llogari prove: të gjitha provat kaluan (25 dhjetor)

### A11: Testet e shportës dhe të porosisë
- [x] **E kryer**
- **Përshkrimi:** teste për shportën (kufiri 20, shënimi, çmimet, shporta e dëmtuar) dhe për çelësin e tentativës.
- **Përgjegjësi:** Artiola
- **Profesori:** R5, K5 · **Madhësia:** S (1) · **Varësitë:** A2, E4
- **Skedarët:** `src/context/__tests__/`, `src/lib/__tests__/tentativa-porosise.test.ts`
- **Pranimi:** `npm test` kalon lokalisht dhe në CI.
- **Testimi:** prishja e qëllimshme e kufirit 20 e rrëzon testin.
- **Commit/PR:** [#71](https://github.com/Artiola0406/aplikacioni-im/pull/71)
- **Si u testua:** `typecheck`, `lint` dhe `npm test` 136/136 lokalisht; CI kaloi; me kufirin e ndryshuar përkohësisht në 21 dështuan 5 teste (25 dhjetor). **Defekt i hapur, ende pa u rregulluar:** porosia mund të dyfishohet kur humbet çelësi i tentativës (`checkout.tsx`, `tentativa-porosise.ts`)

### A12: Restoranti i vërtetë
- [ ] **E kryer**
- **Përshkrimi:** një restorant pranon ta provojë panelin një javë rresht, me menynë dhe të dhënat që jep vetë. Shënohen porositë, anulimet dhe vështirësitë.
- **Përgjegjësi:** Artiola
- **Profesori:** T3, R4 · **Madhësia:** L (3) · **Varësitë:** kontakti: asnjë; prova: A9 (RC), E8
- **Skedarët:** asnjë kod; rezultatet ia jep Enisit për `docs/testuesit.md`
- **Pranimi:** numri real i porosive, edhe nëse është i vogël; leje me shkrim për emrin dhe menynë.
- **Testimi:** vizitë në restorant ditën e parë.
- **Rreziku:** nëse askush nuk pranon ose nuk mbetet një javë para ngrirjes, bëhet një provë e shkurtër në një lokal dhe shkruhet qartë që nuk ishte një javë.
- **Commit/PR:** —
- **Si u testua:** —

### A13: 2 përdorues dhe rregullimet
- [ ] **E kryer**
- **Përshkrimi:** dy testues jashtë ekipit dhe rregullimet nga gjetjet në skedarët e Artiolës, secili me commit të vetin.
- **Përgjegjësi:** Artiola
- **Profesori:** K2, H3 · **Madhësia:** L (3) · **Varësitë:** A9 (RC), E5
- **Skedarët:** sipas gjetjeve, brenda zonës së Artiolës
- **Pranimi:** së paku 2 rregullime që lidhen me një rresht të ditarit.
- **Testimi:** testuesi e përsërit hapin që dështoi.
- **Commit/PR:** —
- **Si u testua:** —

### A14: Videoja dhe mbrojtja
- [ ] **E kryer**
- **Përshkrimi:** skenari dhe xhirimi i videos 2-minutëshe; përgatitja për porosinë, RLS/RPC, sesionin dhe push-in; një ndryshim i vogël live i provuar.
- **Përgjegjësi:** Artiola
- **Profesori:** K5 · **Madhësia:** M (2) · **Varësitë:** A9 (finalja)
- **Skedarët:** linku i videos ia jep Enisit për README
- **Pranimi:** video deri në 2 minuta; Artiola shpjegon pa ndihmë secilin skedar të vet.
- **Testimi:** dy prova me kohëmatës, njëra para një ekipi tjetër.
- **Commit/PR:** —
- **Si u testua:** —

### A15: Njoftimet jashtë aplikacionit
- [x] **E kryer**
- **Përshkrimi:** push-i nuk vjen në APK, sepse `push_tokens` është bosh. Webhook-u, Edge Function dhe Firebase në APK u verifikuan. Mbetet të lexohet gabimi nga telefoni me `adb`. Dy defekte të gjetura në kod: në Android 13+ statusi «refuzuar» para kërkesës së parë merret si refuzim, dhe token-i nuk kërkohet përsëri kur leja jepet te Cilësimet.
- **Përgjegjësi:** Artiola
- **Profesori:** K1, R2 · **Madhësia:** M (2) · **Varësitë:** telefoni i lidhur me USB
- **Skedarët:** `src/lib/njoftimet/regjistrimi.ts`, `src/lib/njoftimet/token-pajisje.ts`, `supabase/functions/send-push/index.ts`
- **Pranimi:** pas hyrjes ka një rresht në `push_tokens`; njoftimi vjen me aplikacionin të mbyllur; logjet tregojnë shkakun e gabimit pa të dhëna personale.
- **Testimi:** APK në instalim të ri, me leje të dhënë menjëherë dhe më vonë.
- **Commit/PR:** `6dc8f9f` (PR #69)
- **Si u testua:** Artiola e provoi në telefon Android (29 dhjetor): njoftimet vijnë jashtë aplikacionit, me logon e Porosia

### A16: Rikuperimi i fjalëkalimit
- [x] **E kryer**
- **Përshkrimi:** kodi pranon 6–10 shifra. Email-i i Supabase-it duhet ta përmbajë kodin; në planin falas kjo kërkon SMTP të vetin, i cili duhet edhe që email-i t'u arrijë njerëzve jashtë ekipit.
- **Përgjegjësi:** Artiola
- **Profesori:** K1, K3 · **Madhësia:** S (1) · **Varësitë:** SMTP, i vendosur nga pronarja
- **Skedarët:** `src/app/harrova-fjalekalimin.tsx`, `src/auth/hyrja.ts`, `supabase/README.md`
- **Pranimi:** një llogari jashtë ekipit e merr kodin dhe e ndryshon fjalëkalimin.
- **Testimi:** telefon: kod i saktë, i gabuar, i skaduar dhe ridërgim.
- **Commit/PR:** [#52](https://github.com/Artiola0406/aplikacioni-im/pull/52)
- **Si u testua:** SMTP i vendosur te Supabase; Artiola e testoi në telefon: kodi erdhi me email, fjalëkalimi u ndryshua dhe hyrja punoi; kodi i gabuar, ridërgimi dhe kodi i vjetër kaluan

### A17: Afati i kërkesave dhe klikimi i dyfishtë
- [ ] **E kryer**
- **Përshkrimi:** afati 9 sekonda mbulon edhe leximin e përgjigjes; ngarkimi mbyllet edhe pas një gabimi të papritur; prekja e dytë e shpejtë injorohet te butonat; fshirja e produktit mbyllet gjatë ekzekutimit. Pesë ekranet e porosive i takojnë E3.
- **Përgjegjësi:** Artiola
- **Profesori:** K1, K3 · **Madhësia:** M (2) · **Varësitë:** A1
- **Skedarët:** `src/lib/fetch-me-timeout.ts`, `src/lib/me-mbrojtje.ts`, `src/components/ui/Button.tsx`, ekranet e adminit, menyja, ofertat, produkti, gjurmimi dhe kontekstet
- **Pranimi:** asnjë ekran nuk mbetet në ngarkim më shumë se afati; dy prekje të shpejta kryejnë një veprim.
- **Testimi:** server prove që ngec pas header-ave; telefon me internet të dobët.
- **Commit/PR:** [#52](https://github.com/Artiola0406/aplikacioni-im/pull/52)
- **Si u testua:** prova lokale; pret provën në telefon

## 5. Detyrat e Enisit

### E1: Zgjedhja e adresës dhe harta
- [x] **E kryer**
- **Përshkrimi:** kur pin-i lëviz shpejt, adresa e vjetër nuk e mbishkruan të renë. Geoapify ka afat kohor. Kur nuk gjendet adresa, mesazhi nuk thotë gabimisht «jashtë Kosovës». Një pllakë harte e pangarkuar nuk e zëvendëson hartën me gabim. Kur kthehet interneti, shenjat mbeten në hartë.
- **Përgjegjësi:** Enisi · **Issue:** [#42](https://github.com/Artiola0406/aplikacioni-im/issues/42)
- **Profesori:** K1, K3, R2 · **Madhësia:** L (3) · **Varësitë:** asnjë
- **Skedarët:** `src/components/lokacioni/ZgjedhesiLokacionit.tsx`, `src/lib/lokacioni/geoapify.ts`, `src/components/harta/mapHtml.ts`, `src/components/harta/KosovaMap.tsx`, `src/hooks/useConnectivity.ts`
- **Pranimi:** adresa përputhet gjithmonë me pin-in e fundit; me leje të refuzuar adresa zgjidhet në hartë ose me kërkim.
- **Testimi:** telefon: tre lëvizje të shpejta, leje e refuzuar, GPS i fikur, Airplane Mode.
- **Commit/PR:** [#56](https://github.com/Artiola0406/aplikacioni-im/pull/56)
- **Si u testua:** `typecheck` dhe `lint`; Enisi provoi në telefon zgjedhjen e adresës, kërkimin, Airplane Mode dhe gjurmimin. Pa shënim për lejen e refuzuar, GPS-in e fikur dhe provën e rregullimeve pas review-së

### E2: Kujtesat hapin porosinë
- [x] **E kryer**
- **Përshkrimi:** prekja e kujtesës «porosi në pritje» ose «pa korrier» e hap porosinë te admini dhe panelin te korrieri. Kujtesat marrin ikonën e vet.
- **Përgjegjësi:** Enisi · **Issue:** [#43](https://github.com/Artiola0406/aplikacioni-im/issues/43)
- **Profesori:** K1, R2 · **Madhësia:** S (1) · **Varësitë:** asnjë
- **Skedarët:** `src/lib/njoftimet/navigimi.ts`, `src/lib/njoftimet/tipi.ts`
- **Pranimi:** të dy tipat punojnë nga lista, nga njoftimi në ekran dhe nga push-i.
- **Testimi:** një porosi `pending` lihet mbi 5 minuta; duhet `pg_cron` aktiv.
- **Commit/PR:** [#57](https://github.com/Artiola0406/aplikacioni-im/pull/57)
- **Si u testua:** `typecheck` dhe `lint`; Enisi provoi në telefon nga lista Njoftimet dhe toast. Push-i me aplikacionin e mbyllur nuk u provua (pret A15)

### E3: Gjendja pa internet dhe formati i çmimit
- [ ] **E kryer**
- **Përshkrimi:** njoftimi «Pa lidhje interneti» shtohet te porositë e klientit, të adminit dhe të korrierit. Kur dështon rifreskimi, të dhënat e fundit mbeten në ekran. Çmimet përdorin `formatEuro`.
- **Përgjegjësi:** Enisi · **Issue:** [#44](https://github.com/Artiola0406/aplikacioni-im/issues/44)
- **Profesori:** K3, R1 · **Madhësia:** M (2) · **Varësitë:** A1 (dallimi `notFound` dhe mesazhet shqip)
- **Skedarët:** `src/app/(tabs)/orders/index.tsx`, `src/app/(tabs)/orders/[id].tsx`, `src/app/(admin)/(panel)/orders.tsx`, `src/app/(courier)/(panel)/index.tsx`, `src/app/(courier)/order/[id].tsx`
- **Pranimi:** asnjë nga 5 ekranet nuk zbrazet kur ikën interneti; veprimet japin mesazh të qartë.
- **Testimi:** secili ekran hapet, fiket interneti, rifreskohet, kthehet interneti.
- **Commit/PR:** —
- **Si u testua:** —

### E4: Testet automatike dhe CI
- [x] **E kryer**
- **Përshkrimi:** `jest-expo` me teste për statuset, telefonin, kufijtë, çmimet dhe krahasimin e shportës. GitHub Actions nis `typecheck`, `lint` dhe `test` në çdo Pull Request.
- **Përgjegjësi:** Enisi · **Issue:** [#45](https://github.com/Artiola0406/aplikacioni-im/issues/45)
- **Profesori:** R5, K5 · **Madhësia:** L (3) · **Varësitë:** asnjë
- **Skedarët:** `package.json`, `package-lock.json`, `tsconfig.json`, `src/lib/__tests__/`, `.github/workflows/ci.yml`
- **Pranimi:** së paku 25 raste; CI kalon pa asnjë sekret.
- **Testimi:** një Pull Request me gabim të qëllimshëm duhet të dështojë në CI.
- **Commit/PR:** PR #58, PR #65
- **Si u testua:** `typecheck`, `lint` pa paralajmërime, `npm test` 80/80 dhe `expo-doctor` 20/20 (25 dhjetor); CI kalon pa sekrete. Dështimi me gabim të qëllimshëm u provua vetëm lokalisht (`npm test`), jo me Pull Request në CI

### E5: Ditari i 5 përdoruesve
- [x] **E kryer**
- **Përshkrimi:** tabela e ditarit, udhëzimi për testuesin dhe 3 testues të Enisit. Mbledh gjetjet e Artiolës dhe të ekipit tjetër; gjetjet e restorantit nuk kërkohen.
- **Përgjegjësi:** Enisi · **Issue:** [#46](https://github.com/Artiola0406/aplikacioni-im/issues/46)
- **Profesori:** K2, H3, T3 · **Madhësia:** M (2) · **Varësitë:** A9 (RC)
- **Skedarët:** `docs/testuesit.md`, `docs/udhezuesi-i-testuesve.md`
- **Pranimi:** 5 njerëz jashtë ekipit; data, telefoni, detyra, gjetja, rëndësia dhe commit-i. Vetëm inicialet, pa numra telefoni.
- **Testimi:** secili testues e kryen listën e seksionit 7 pa ndihmë.
- **Commit/PR:** PR #73, #75, #76
- **Si u testua:** 7 testues jashtë ekipit (5 klientë, 2 korrierë), të gjetur nga Artiola dhe Enisi; secili testoi pa ndihmë (User 1–5 nga 16 dhjetori, User 6 dhe 7 më 26 dhjetor). Gjithsej tani 14 testues, shih `testuesit.md`.

### E6: Materialet e dyqanit
- [ ] **E kryer**
- **Përshkrimi:** ikona 512×512, grafika 1024×500, pamjet e ekranit nga tri rolet, përshkrimi i shkurtër dhe i plotë, përgjigjet për Data safety.
- **Përgjegjësi:** Enisi · **Issue:** [#47](https://github.com/Artiola0406/aplikacioni-im/issues/47)
- **Profesori:** K4 · **Madhësia:** M (2) · **Varësitë:** A9 (RC)
- **Skedarët:** `docs/play-store.md` (i ri), `assets/store/` (i ri)
- **Pranimi:** Artiola e plotëson Play Console vetëm duke kopjuar; pamjet nuk tregojnë të dhëna personale.
- **Testimi:** kontroll i përmasave dhe ngarkimi i pranuar nga Play.
- **Commit/PR:** —
- **Si u testua:** —

### E7: README dhe privatësia
- [ ] **E kryer**
- **Përshkrimi:** README me gjendjen reale, testet, videon dhe ndarjen e punës. Politika përmend jsDelivr dhe Google Maps, afatin e korrierit dhe rregullin e ri të fshirjes, në të dyja gjuhët; linku `#fshirja` mbetet i njëjtë për Play. Dokumentet e vjetra shënohen si historike.
- **Përgjegjësi:** Enisi · **Issue:** [#48](https://github.com/Artiola0406/aplikacioni-im/issues/48)
- **Profesori:** K4, K5, H3, T1, R3 · **Madhësia:** M (2) · **Varësitë:** A2, A5, E4
- **Skedarët:** `README.md`, `docs/privatesia.html`, `HARTA.md`
- **Pranimi:** çdo fjali përputhet me kodin; të gjitha linket hapen pa llogari.
- **Testimi:** linket në dritare private dhe në telefon.
- **Commit/PR:** —
- **Si u testua:** —

### E8: Fotot e produkteve
- [x] **E kryer**
- **Përshkrimi:** Fanta dhe Sprite nuk shfaqin më Coca-Colën, pica të ndryshme nuk ndajnë foto të gabuar, dhe URL-ja e vendosur nga admini ka përparësi.
- **Përgjegjësi:** Enisi · **Issue:** [#49](https://github.com/Artiola0406/aplikacioni-im/issues/49)
- **Profesori:** K1, T3 · **Madhësia:** S (1) · **Varësitë:** asnjë
- **Skedarët:** `src/data/fotot-produkteve.ts`, `src/lib/burimi-foto-produktit.ts`
- **Pranimi:** fotoja e re e adminit shihet te menyja; produktet pa foto shfaqin vend-mbajtësin.
- **Testimi:** menyja, detaji dhe forma e adminit. Para ndryshimit kontrollohen URL-të ekzistuese.
- **Commit/PR:** [#59](https://github.com/Artiola0406/aplikacioni-im/pull/59)
- **Si u testua:** `typecheck` dhe `lint`; Enisi provoi në telefon menynë, URL-në e adminit dhe vend-mbajtësin; review nga Artiola

### E9: Rregullimet nga përdoruesit
- [ ] **E kryer**
- **Përshkrimi:** gjetjet që bien në skedarët e Enisit, secila me commit të vetin.
- **Përgjegjësi:** Enisi · **Issue:** [#50](https://github.com/Artiola0406/aplikacioni-im/issues/50)
- **Profesori:** K2 · **Madhësia:** S (1) · **Varësitë:** E5
- **Skedarët:** sipas gjetjeve, brenda zonës së Enisit
- **Pranimi:** së paku 1 rregullim i lidhur me një rresht të ditarit.
- **Testimi:** testuesi e përsërit hapin që dështoi.
- **Commit/PR:** —
- **Si u testua:** —

### E10: Demo dhe mbrojtja
- [ ] **E kryer**
- **Përshkrimi:** roli i adminit dhe korrierit në video; përgatitja për hartën, njoftimet, testet dhe CI; një ndryshim i vogël live i provuar.
- **Përgjegjësi:** Enisi · **Issue:** [#51](https://github.com/Artiola0406/aplikacioni-im/issues/51)
- **Profesori:** K5 · **Madhësia:** M (2) · **Varësitë:** A9 (finalja)
- **Skedarët:** `README.md` (linku i videos)
- **Pranimi:** Enisi shpjegon pa ndihmë secilin skedar të vet.
- **Testimi:** dy prova me kohëmatës, njëra para një ekipi tjetër.
- **Commit/PR:** —
- **Si u testua:** —

## 6. Ndarja e punës

Madhësia: S = 1 pikë, M = 2 pikë, L = 3 pikë.

| | Pikë | Përqindja |
|---|---|---|
| Artiola (A1–A17) | 32 | 63% |
| Enisi (E1–E10) | 19 | 37% |
| Gjithsej | 51 | 100% |

| Zona | Kush | Kujdes |
|---|---|---|
| `supabase/`, `src/auth/`, `src/context/`, `src/lib/orders.ts`, `src/lib/courier.ts`, checkout, `scripts/` | Artiola | |
| Harta, lokacioni, njoftimet, fotot, 5 ekranet e E3 | Enisi | |
| `package.json` | Enisi (E4) | A11 nis pas bashkimit të E4 |
| `README.md` | Enisi (E7, E10) | Artiola ndryshon vetëm linkun e APK-së, me marrëveshje |
| `docs/testuesit.md` | Enisi | Artiola ia dërgon rezultatet |
| `AGENTS.md`, `CLAUDE.md`, `docs/PLANI.md` | Artiola | |

Një degë dhe një Pull Request për detyrë; `git pull` para çdo detyre.

### Rrjedha e detyrave të Enisit

1. Enisi e kryen detyrën në degën e vet dhe hap Pull Request me `Refs #numri` (jo `Closes`).
2. Enisi shkruan në issue çka ka bërë dhe si e ka testuar, dhe i kërkon Artiolës review.
3. Artiola bën review. Nëse ka gabime, Enisi i rregullon.
4. Pas aprovimit bëhet merge dhe Enisi e mbyll issue-n.

## 7. Lista e provës manuale

Për çdo RC dhe për secilin nga 5 përdoruesit:

- [ ] Instalim në telefon të pastër nga linku publik
- [ ] Menyja pa llogari, pastaj regjistrimi
- [ ] Porosi me dërgesë dhe porosi me marrje në lokal
- [ ] Anulim kur është «Në pritje»
- [ ] Admini: pranon, shënon gati, liron nga korrieri
- [ ] Korrieri: merr, niset, dorëzon; klienti e sheh në hartë
- [ ] Njoftimet me ekran të mbyllur
- [ ] Pa internet: në nisje, gjatë porosisë dhe gjatë dërgesës
- [ ] Leja e lokacionit dhe e njoftimeve e refuzuar
- [ ] Fusha bosh, telefon i gabuar, nën 5 €
- [ ] Restoranti i mbyllur
- [ ] Pamja e errët, shkrimi i madh, telefoni i vogël
- [ ] Rikuperimi i fjalëkalimit dhe fshirja e llogarisë
- [ ] Korrieri mbi 1 orë «Në rrugë» me ekranin hapur

## 8. Mbulimi i review-së

| Pika | Detyrat | Gjendja sot |
|---|---|---|
| K1 | A2, A3, A6, A9, A15, A16, A17, E1, E2, E8 | Pjesërisht: APK punon; mungon telefoni i ekipit tjetër |
| K2 | A13, E5, E9 | Pjesërisht: testimi me përdorues u krye |
| K3 | A1, A2, A4, A16, A17, E1, E3 | Pjesërisht: pa internet u provua; mungojnë leja dhe fushat bosh |
| K4 | A5, A8, A10, E6, E7 | Pjesërisht: privatësia dhe ikona |
| K5 | A7, A11, A14, E4, E7, E10 | Pjesërisht: README |
| H1 | — | **Kryer:** repo-ja është publike |
| H2 | A9 | **Kryer** për beta-n, sipas provës së ekipit; përsëritet për finalen |
| H3 | A13, E5, E7 | Privatësia dhe testimi me përdorues u kryen |
| T1 | E7 | **Kryer:** hapet pa llogari |
| T2 | A9 | **Kryer** nga ekipi; përsëritet me restorantin |
| T3 | A12, E5, E8 | Pjesërisht: E5 u krye |
| R1 | A2, A3, A4, E3 | Rrjedha u provua; mbeten rregullimet |
| R2 | A15, E1, E2 | Push-i vjen edhe jashtë aplikacionit; mbeten harta dhe kujtesat |
| R3 | A2, A5, A7, A10, E7 | Pjesërisht |
| R4 | A12 | Mungon |
| R5 | A6, A11, E4 | Mungon |

## 9. Vetëm nëse mbetet kohë

- **Zona e dërgesës:** kufiri i sotëm është drejtkëndësh dhe përfshin edhe Shkupin e Preshevën. Kërkon pikën dhe rrezen reale të restorantit.
- Importi i brendshëm `expo-router/build` në 7 skedarë.
- Ndarja e `checkout.tsx` dhe `profile.tsx` në pjesë më të vogla.
- Kontrasti i tekstit të bardhë mbi portokalli.

## 10. Kufizime të njohura

- GPS-i punon vetëm me aplikacionin hapur. Kur korrieri hap Google Maps, gjurmimi ndalet. Gjurmimi në sfond është jashtë fushës së projektit.
- Publikimi në Play kërkon 12 testues për 14 ditë, prandaj nuk arrihet para Demo Day dhe nuk vlerësohet.

## 11. Afatet e detyrueshme të profesorit

- **27 dhjetor, 23:59:** commit i ri dhe linku i APK-së në README (kryer)
- **30 dhjetor:** APK-ja në telefonin e një ekipi tjetër; provat pa internet, me leje të refuzuar dhe me fusha bosh
- **6 janar:** listing-u i plotë në Play, build-i i ngarkuar, QA mes ekipeve
- **12 janar, 20:00:** tag-u `demo-day` dhe APK-ja në GitHub Release; pas kësaj nuk ndryshon asgjë
- **13 janar, 09:30, K3:** Demo Day
