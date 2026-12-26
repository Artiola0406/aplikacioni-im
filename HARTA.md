# Harta e produktit

> **Shënim:** Ky dokument është **historik** (vizion i hershëm i produktit). Për gjendjen aktuale të aplikacionit dhe rregullat e zhvillimit vlejnë **kodi** në repozitory dhe **AGENTS.md**.

## Puna e vetme
Klienti bën një porosi ushqimi nga menyja deri në dorëzim dhe e sheh statusin pa telefonuar restorantin.

## Rrjedha kryesore
1. **Menyja:** klienti shikon produktet sipas kategorive.
2. **Detajet e produktit:** shikon përshkrimin dhe çmimin dhe e shton në shportë.
3. **Shporta:** ndryshon sasitë dhe shikon totalin.
4. **Checkout:** plotëson emrin, telefonin dhe adresën dhe konfirmon porosinë (pagesa me para në dorë).
5. **Restoranti:** pranon, përgatit dhe e shënon gati për dërgesë.
6. **Korrieri:** merr porosinë, niset dhe (fillimisht) **simulon** lëvizjen; klienti e ndjek **statusin dhe hartën në kohë reale** (Supabase Realtime).
7. **Dorëzimi:** korrieri e shënon porosinë të dorëzuar.

## Skica e ekraneve
![c:\Users\aqoll\Downloads\Food Delivery App Flow Storyboard.png](docs/skica.jpg)

## MVP: brenda
- Menyja e restorantit me produkte dhe çmime
- Detajet e produktit
- Shporta me llogaritje të totalit
- Regjistrimi dhe hyrja (rolet: klient, admin restoranti, korrier)
- Checkout me pagesë me para në dorë
- Statusi i porosisë dhe historiku
- Panel restoranti (porosi, menu)
- Panel korrieri (marrje porosie, simulim lokacioni)
- **Hartë** me shenjë korrieri dhe **Realtime** për status/lokacion
- **Simulim** i rrugës së korrierit (para GPS real në foreground)

## MVP: jashtë (për tani)
- GPS real në background / ekran të fikur (development build)
- Pagesa online me kartelë
- Njoftimet push
- Paneli web i restorantit