# Projekti: aplikacion për porosi ushqimi
- Qëllimi: aplikacion mobil për porosi ushqimi nga restorant lokal në Skenderaj/Mitrovicë; klienti shfleton menynë, porosit me para në dorë dhe ndjek statusin deri në dorëzim.
- Puna e vetme: klienti bën një porosi nga menyja deri në dorëzim dhe e sheh statusin pa telefonuar restorantin.
- Stack: Expo SDK 58, Expo Router, TypeScript dhe Supabase.
- Struktura: rrugët në `src/app`, komponentët në `src/components`, klienti Supabase në `src/lib/supabase.ts`.
- Tabela aktuale në Supabase: products (id, name, description, price, category, is_available).
- Statusi i projektit: aplikacioni ka UI, autentifikim, shportë, porosi, panel admin dhe panel korrieri. Të dhënat demo janë hequr nga burimi. Migrimet Faza 3–5 janë në `supabase/migrations/` dhe ekzekutohen manualisht në Dashboard.
- **Brenda MVP-së (Faza 5+):** roli korrieri (`driver`), statusi i porosisë deri në dorëzim, **Supabase Realtime** për status dhe lokacion, **hartë** me shenjë korrieri; gjurmimi fillon me **simulim** (koordinata të paracaktuara), pastaj GPS real në foreground.
- **Jashtë MVP-së:** paneli web, pagesa online me kartelë, njoftimet push, GPS në background / ekran të fikur (kërkon development build).

## Agjenti
- Agjenti që punon në këtë projekt: Cursor (modaliteti Agent).
- Si punon: lexon AGENTS.md para çdo detyre; ndryshon vetëm skedarët që kërkohen; nuk instalon paketa pa nevojë; para çdo ndryshimi që prek Expo lexon dokumentacionin e SDK 58.
- Siguria: asnjëherë nuk vendos çelësa ose fjalëkalime në kod ose në Git; .env.local mbetet jashtë repository-t; përdoret vetëm çelësi publishable i Supabase.
- Rrjedha e punës: një ndryshim i vogël → testim në telefon → përdoruesja lexon diff-in → commit nga përdoruesja.
- Komandat në Windows: npx.cmd, npm.cmd. Para çdo detyre të përfunduar: npx.cmd tsc --noEmit dhe npx.cmd expo lint.
- Rregulla për ndarjen e punës: ky projekt kryhet nga dy studentë; mos ndrysho pjesën e tjetrit pa u njoftuar.

# Projekti: aplikacion për porosi ushqimi

Aplikacion mobil për porosi ushqimi nga një restorant lokal (Skenderaj/Mitrovicë). Klienti e shikon menynë, e shton produktin në shportë, bën porosinë (pagesë me para në dorë) dhe e ndjek statusin deri në dorëzim.

- Puna e vetme: klienti bën një porosi nga menyja deri në dorëzim dhe e sheh statusin pa telefonuar restorantin.
- Stack: Expo SDK 58, Expo Router (rrugët në src/app), TypeScript, Supabase (Postgres, Auth, RLS).
- Gjuha e ndërfaqes: shqip. Në tabela përdoren emra anglisht (products, orders).
- Rregull: ndrysho vetëm çfarë kërkohet, mos instalo biblioteka pa nevojë, mos vendos çelësa në kod.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md


## PROJECT DECISIONS (v2): READ BEFORE EVERY TASK

NAME: Porosia. Mixed-menu restaurant: pizza, burgers, salads, drinks, desserts.
LANGUAGE: the app UI is Albanian only (standard Albanian, no Gheg dialect, no English words in the UI).
Code, comments, variable names and commit messages stay in English. Currency is €; prices are stored in cents.
BRANDING: primary orange #F2600C, accent red #D92D20. Light and dark theme follow the phone
(useColorScheme), with a central theme in src/theme/. Logo: assets/images/logo.png (contains no text).
Every color comes from the theme; no hardcoded colors in screens.

ROLES: customer, restaurant_admin, driver. A courier registers as a normal customer and the admin
promotes them to courier by email (RPC set_user_role). Never use a service-role key in the app.

ORDER FULFILLMENT: the customer chooses Delivery or Pickup at checkout
(orders.fulfillment_type = 'delivery' | 'pickup'). Delivery fee = 0. Minimum order = 5.00 €
(500 cents), enforced on the server inside create_order. Payment is cash only.

ORDER STATUSES (DB values, with Albanian UI labels):
  pending            = "Në pritje"
  preparing          = "Në përgatitje"
  ready_for_delivery = "Gati" (for pickup: "Gati për marrje")
  on_the_way         = "Në rrugë" (delivery only)
  delivered          = "E dorëzuar" (for pickup: "E marrë")
  cancelled          = "E anuluar"
The status 'confirmed' is removed.
Delivery flow: pending > preparing > ready_for_delivery > (courier claims) on_the_way > delivered.
Pickup flow:   pending > preparing > ready_for_delivery > delivered (set by the admin).
Cancellation: the customer only from pending; the admin from pending, preparing, ready_for_delivery.
Statuses change only through RPCs (admin_set_order_status, claim_order, set_delivery_status,
cancel_my_order), never through a direct table update from the app.

NOT INCLUDED: maps, GPS, courier tracking, courier_locations, location simulation, push notifications,
Google/Apple login, "Remember me", online payment. Do not install react-native-maps or expo-location.
Remove the existing simulation code.

NOTIFICATIONS: when the status of a customer's order changes, an in-app banner appears on any screen,
using Supabase Realtime on the orders table (filtered by user_id) with polling every 20 s as a fallback.

RESTAURANT: table restaurant_settings (single row): name, phone, address, hours_text, is_open.
The admin has an Open/Close restaurant switch. When is_open = false, create_order rejects the order,
the customer sees a "Restoranti është mbyllur" banner, and checkout is disabled.

PRODUCTS: fields: name, description, ingredients, price_cents, category (free text), image_url,
is_available, is_offer, offer_price_cents. Effective price = offer_price_cents when is_offer = true,
otherwise price_cents. Prices are always calculated on the server (create_order). Categories are dynamic:
a dropdown of existing categories plus a "New category" option. A product with no photo or a broken
image link shows a placeholder with an icon (ProductImage component).

CART: each line has an optional note (e.g. "no onions"), stored in order_items.note and shown
to the admin and the courier.

AUTH: no email confirmation. Password reset uses a CODE sent by email (resetPasswordForEmail, verifyOtp
type 'recovery', updateUser), with no deep link. Profile: the user can edit name, phone and a saved
address (profiles.default_address), which is auto-filled at checkout.

ADMIN DASHBOARD: minimal: number of pending orders, number of products, and the open/close switch.

RULES FOR CURSOR: do not delete work unrelated to the task; change only the files of the task;
handle loading, empty and error states on every screen; after changes run npx tsc --noEmit and
npx expo lint and fix all errors; Expo SDK 58 (check the API before using any package);
commit with a clear message.