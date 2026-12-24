# Materialet për Google Play — Porosia (E6)

Ky dokument është për **Artiola Qollaku** (Play Console). Kopjo tekstet dhe ngarko skedarët nga `assets/store/`.

---

## Të dhënat bazë

| Fusha | Vlera |
|--------|--------|
| Emri (≤ 30 shenja) | Porosia |
| Gjuha kryesore | shqip |
| Lloji | aplikacion, falas |
| Kategoria | Food & Drink |
| Paketa | `com.artiola.porosia` |
| Politika e privatësisë | https://artiola0406.github.io/aplikacioni-im/privatesia.html |
| Fshirja e llogarisë | https://artiola0406.github.io/aplikacioni-im/privatesia.html#fshirja |
| Emaili i kontaktit | e plotëson Artiola në Play Console |

---

## Përshkrimi i shkurtër (≤ 80 shenja)

```
Porosit ushqim nga restoranti yt lokal dhe ndiqe dërgesën në hartë.
```

*(67 shenja)*

---

## Përshkrimi i plotë (≤ 4000 shenja)

```
Porosia e bën më të lehtë porositjen e ushqimit nga një restorant lokal, pa telefonata dhe pa mesazhe.

Për klientin:
• Shiko menynë dhe ofertat pa krijuar llogari
• Zgjidh dërgesë ose marrje në lokal
• Shëno adresën në hartë
• Shto shënim për çdo produkt
• Paguaj me para në dorë
• Ndiqe statusin e porosisë dhe korrierin në hartë gjatë dërgesës
• Merr njoftime kur ndryshon porosia
• Anuloje porosinë derisa është në pritje

Për restorantin:
• Prano dhe përgatit porositë nga një vend i vetëm
• Ndrysho produktet, çmimet dhe ofertat
• Hape ose mbylle pranimin e porosive

Për korrierin:
• Merr dërgesat e gatshme
• Shiko adresën dhe ndaj lokacionin vetëm gjatë dërgesës, me aplikacionin të hapur

Porosia minimale është 5.00 €. Lokacioni nuk përdoret kur aplikacioni është i mbyllur. Aplikacioni është zhvilluar si projekt universitar.
```

*(rreth 930 shenja — nën kufirin 4000)*

---

## Pamjet e ekranit

**Status:** pamjet `01`–`06` **mungon ende** — Enisi i bën në telefon me **APK-në RC (A9)** dhe i vendos në `assets/store/` me emrat më poshtë. Pas ngarkimit, plotëso kolonën «Përmasa».

| Skedar | Gjendja | Përmasa (px) | Tekst alternativ (≤ 140 shenja) |
|--------|---------|--------------|----------------------------------|
| `01-menyja.png` | mungon | — | Menyja e klientit me kategori ushqimi dhe çmime; pa të dhëna personale në ekran. |
| `02-produkti.png` | mungon | — | Detaji i një produkti me foto, përshkrim dhe shtim në shportë. |
| `03-checkout.png` | mungon | — | Përfundimi i porosisë me adresë në hartë dhe pagesë me para në dorë. |
| `04-gjurmimi.png` | mungon | — | Harta me shenjën e klientit dhe korrierin gjatë statusit «Në rrugë». |
| `05-admini.png` | mungon | — | Lista e porosive te administratori i restorantit, vetëm porosi prove. |
| `06-korrieri.png` | mungon | — | Detaji i dërgesës për korrierin me adresë dhe butona dërgese. |

**Kërkesat Google (vertikale):** gjerësi ≥ 1080, lartësi ≥ 1920, asnjë anë > 3840, raporti ana e gjatë / ana e shkurtër ≤ 2,3; PNG 24-bit pa alfa ose JPEG ≤ 8 MB; pa korniza telefoni dhe pa tekst shtesë mbi pamje.

**Udhëzime për Enisin:** përdor «Klient Prove», telefon `044000000`, adresë publike në hartë; hiq shiritet e tepërt të sistemit vetëm me prerje; mos shfaq gabime, «Pa lidhje interneti» ose «Simulo lëvizjen» (dev).

---

## Grafika e dyqanit (të gatshme)

| Skedar | Përmasa | Përdorimi në Play Console |
|--------|---------|---------------------------|
| `assets/store/ikona-512.png` | 512 × 512 | Ikona e aplikacionit |
| `assets/store/grafika-1024x500.png` | 1024 × 500 | Grafika e veçorisë (Feature graphic) |

Sfondi i grafikës përdor ngjyrën e cepit të logos (`rgb(252, 240, 220)`), afër `#FFF3E3`.

---

## Data safety

Përmbledhje për formularin «Data safety» në Play Console. Kolona **Ndahet** lëhet bosh këtu — shiko pyetjet për Artiolën më poshtë.

| Lloji në Play | Çfarë është te Porosia | Mblidhet | Ndahet | E detyrueshme | Qëllimi | Skedari që e vërteton |
|---------------|------------------------|----------|--------|---------------|---------|------------------------|
| Name | Emri në llogari (`full_name`); emri i klientit në porosi | Po | ? | Po për porosi; në regjistrim emri kërkohet | App functionality, Account management | `src/auth/hyrja.ts`, `src/lib/orders.ts` (RPC `create_order`) |
| Email address | Hyrja / llogaria Supabase Auth | Po | ? | Po | App functionality, Account management | `src/auth/hyrja.ts` |
| Phone number | Opsional në profil; i detyrueshëm në checkout për porosi | Po | ? | Jo në regjistrim; po në porosi | App functionality | `src/lib/telefoni-kosoves.ts`, `src/lib/orders.ts` |
| Address | Adresa e dërgesës (tekst + koordinata) | Po | ? | Vetëm për dërgesë | App functionality | `src/lib/orders.ts`, checkout |
| Approximate location | Pikë e dërgesës në hartë | Po | ? | Kur zgjedh dërgesë | App functionality | `src/lib/lokacioni/gps.ts`, `src/components/lokacioni/` |
| Precise location | Koordinata e dërgesës; pozicioni i korrierit gjatë `on_the_way` | Po | ? | Po për dërgesë / gjurmim aktiv | App functionality | `src/lib/lokacioni/kurrier-shkrimi.ts`, `src/hooks/useCourierTracking.ts` |
| User IDs | UUID i përdoruesit (Supabase `auth.uid()`) | Po | ? | Po | App functionality, Account management | `src/lib/supabase.ts`, tabela `profiles` |
| Purchase history | Porositë, artikujt, totalet | Po | ? | Po për përdorimin e aplikacionit | App functionality | `src/lib/orders.ts` |
| Other user-generated content | Shënime në rreshta porosie; udhëzime dërgese | Po | ? | Jo | App functionality | `create_order`, `order_items.note` |
| Device or other IDs | Token push (Expo) + emri/modeli i pajisjes | Po | ? | Jo (njoftime) | App functionality | `src/lib/njoftimet/token-pajisje.ts`, RPC `register_push_token` |

**Pyetje shtesë në formular:**

- Të dhënat enkriptohen gjatë transferimit: **po** (HTTPS te Supabase, Geoapify, Expo push).
- Përdoruesi mund të kërkojë fshirjen: **po** (ekrani i profilit + RPC `delete_my_account`; email në privatësi).
- **Nuk** mblidhen të dhëna kartele; **nuk** ka reklama në aplikacion.

**Shënim:** Kërkesat për harta/rrugëtime te **Geoapify** (`src/lib/lokacioni/geoapify.ts`) dërgojnë koordinata/adresa te ofruesi i hartave. Hapja e Google Maps nga aplikacioni (`src/lib/lokacioni/google-maps.ts`) ndodh vetëm kur përdoruesi shtyp lidhjen; nuk është ruajtje e vazhdueshme në bazë.

---

### Për vendim nga Artiola

1. **«Ndahet» me shërbimet e palës së tretë:** A deklarohen **Supabase**, **Expo** (njoftime push, shpesh me **Firebase** në Android — `google-services.json`), dhe **Geoapify** si «service provider» / përpunues sipas përkufizimit të Google? Nga kjo varet nëse përgjigjja «Ndahet» është **po** për rreshtat e tabelës.

2. **Të dhënat e detyrueshme:** Telefoni është **opsional** në regjistrim (`phone` mund të jetë `null` te `src/auth/hyrja.ts`), por **i detyrueshëm** kur krijohet porosi me dërgesë. Si e zgjedh formularin për «Phone number» — i detyrueshëm vetëm për funksionin e porosisë?

3. **Modeli i pajisjes:** `Device.modelName` / `deviceName` dërgohet te RPC `register_push_token` (`p_device_name` në `src/lib/njoftimet/token-pajisje.ts`). A e deklaron këtë si «Device or other IDs», si «Diagnostics», apo jo në Data safety?

---

## Qasja për Google (testim të brendshëm)

Google duhet të marrë **tre llogari prove** me role të ndryshme:

1. **Klient (customer):** hap aplikacionin → shiko **Menynë** dhe **Ofertat** → shto në shportë → **Hyr** / regjistrohu nëse duhet → **Checkout** me dërgesë ose marrje.
2. **Administrator (restaurant_admin):** hyr → paneli **Porositë** → detaji porosie → ndryshim statusi / produkte.
3. **Korrier (driver):** hyr → **Të disponueshme** / **Të miat** → merr porosi → detaj → nis dhe përfundo dërgesën.

**Kredencialet** (email / fjalëkalim) i vendos **Artiola vetëm në Play Console**, jo në këtë dokument dhe jo në Git.

---

## Lista e ngarkimit për Artiolën

- [ ] Të dhënat bazë (emër, kategori, paketa, falas)
- [ ] Përshkrimi i shkurtër dhe i plotë (kopjo nga seksionet më sipër)
- [ ] Ikona: `assets/store/ikona-512.png`
- [ ] Grafika: `assets/store/grafika-1024x500.png`
- [ ] 6 pamje ekrani (pas ngarkimit nga Enisi në repo)
- [ ] URL privatësia dhe fshirja e llogarisë
- [ ] Formulari **Data safety** (me vendimet e seksionit «Për vendim»)
- [ ] **Rating i përmbajtjes** / mosha (sipas udhëzimeve aktuale të Google)
- [ ] **Qasja për Google** + llogaritë prove
- [ ] **Internal testing** — ngarko AAB/APK nga build-i RC ose production
- [ ] Në fushën e komenteve për reviewer: përshkruaj që është restorant i vetëm, pagesë cash, projekt universitar

---

## Referenca Google (kontrollo para publikimit)

- [Udhëzimet për grafikat e dyqanit](https://support.google.com/googleplay/android-developer/answer/9866151)
- [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469)

Nëse Google ndryshon kufijtë (përmasa, raportet), përditëso këtë skedar dhe pamjet përpara submit-it.