# Testimi i aplikacionit

Këtu shënohen provat e bëra nga ekipi në telefon. Përdoruesit jashtë ekipit shënohen veçmas.

## 24 dhjetor 2026 — APK `v1.0.0-beta.1`

- Kodi: commit `cd57df9`
- Build: EAS, profili `preview` (Android)
- Provoi: ekipi

| # | Prova | Hapat | Rezultati |
|---|---|---|---|
| 1 | Njoftimet push | Klienti lejon njoftimet, bën porosi dhe mbyll ekranin; admini shtyp «Fillo përgatitjen» | Kaloi: njoftimi erdhi menjëherë |
| 2 | Ndërrimi i llogarisë | Dalje dhe hyrje me llogari tjetër në të njëjtin telefon | Kaloi: njoftimet e llogarisë së parë nuk vijnë më në atë telefon |
| 3 | Porosia e plotë | Klienti porosit, admini e përgatit, korrieri e merr, niset dhe e dorëzon | Kaloi |

### Sjellja pa internet

Aplikacioni nuk u rrëzua. U vërejt:

- **Profili i pangarkuar:** del «Profili nuk u lexua» me mesazhin për internetin dhe butonin «Provo përsëri». Nuk ka ridrejtim automatik, që të mos hapet paneli i gabuar.
- **Profili i ngarkuar:** aplikacioni hapet dhe lart del njoftimi «Pa lidhje interneti».
- **Butonat «+» dhe të porosive:** janë të çaktivizuar.
- **Veprimet e tjera:** del një mesazh gabimi për internetin me butonin «Provo përsëri».

## Për t'u rregulluar më vonë

- [ ] Sjellja pa internet: të rishikohet përvoja e përshkruar më sipër (mesazhet dhe butonat e çaktivizuar).

## Ende pa u provuar

- [ ] Leja e lokacionit e refuzuar
- [ ] Fusha bosh ose të gabuara në checkout
- [ ] Instalimi në telefonin e një ekipi tjetër
- [ ] 5 përdorues jashtë ekipit
