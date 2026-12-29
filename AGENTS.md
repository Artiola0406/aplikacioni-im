AGENTS.md — Porosia

Read this whole file before any task. If this file and the code disagree, stop and report it.

1. Project

Porosia is a mobile food-ordering app for ONE local restaurant (Skenderaj / Mitrovicë, Kosovo), built by two students: Artiola Qollaku and Enis Hetemi. Customers browse the menu, order (delivery or pickup, cash only) and track the order. The restaurant admin manages products, orders and couriers. Couriers claim and deliver orders.

Out of scope (do not add): online card payment, Google/Apple login, "remember me", web admin panel, multiple restaurants, background / screen-off GPS, react-native-maps or native MapLibre.

Restaurant name, address, phone and hours in src/config/restaurant.ts are temporary. Do not invent real data.

2. Stack
Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router, React Compiler, typed routes
Supabase (Auth, Postgres, RLS, RPC, Realtime, Edge Function send-push)
Maps: MapLibre GL JS inside a WebView, Geoapify (tiles, search, reverse geocoding), expo-location (foreground only)
Package manager: npm. Portrait only. Light and dark mode.
Expo changes often — do not trust training data

Before writing code that touches Expo, EAS or React Native APIs, check the SDK version in package.json and read https://docs.expo.dev/versions/v58.0.0/ (index: https://docs.expo.dev/llms.txt).

3. Commands (Windows PowerShell; use npx.cmd if npx is blocked)
npm install
npm start
npx expo install <package>    # always, instead of npm install for Expo/RN packages
npm run typecheck
npm run lint
npx expo-doctor
4. Structure
src/app/ routes only (Expo Router): (tabs), (admin), (courier), auth and checkout screens
src/components/ (+ ui/), src/hooks/, src/context/, src/auth/
src/lib/ Supabase and domain logic, src/config/, src/theme/, src/types.ts and src/types/
supabase/ SQL, seed and Edge Functions; assets/; docs/
Import alias: @/* → src/*
5. Roles
Role (profiles.role)	Can
customer (default)	menu, cart, checkout, own orders, cancel while pending, own profile, delete account
restaurant_admin	dashboard, products, all orders, open/close restaurant, couriers
driver	claim delivery orders, update delivery status, share location while delivering

Protect admin and courier routes in their _layout.tsx AND in the database (RLS / RPC). Hiding a button is not security.

6. Order flow

Database values: pending, preparing, ready_for_delivery, on_the_way, delivered, cancelled.

Create → pending: RPC create_order
pending → preparing → ready_for_delivery: admin, RPC admin_set_order_status
Pickup: ready_for_delivery → delivered: admin
Delivery: courier claim_order, then set_delivery_status: on_the_way → delivered
Cancel: customer only while pending (cancel_my_order); admin from pending, preparing, ready_for_delivery
Release: admin only, RPC admin_release_order, delivery orders: on_the_way or claimed ready_for_delivery → ready_for_delivery without courier. A courier with an active order cannot lose the driver role or be deleted

UI labels come ONLY from getStatusLabel() (src/lib/order-status.ts): ready_for_delivery is "Gati" for delivery and "Gati për marrje" for pickup.

7. Business rules (enforce on the server)
Minimum order 5.00 € (MINIMUM_ORDER_CENTS = 500); delivery is free; cash only
Money is handled in cents; prices and totals are always recomputed by create_order, never trusted from the app
Offers: is_offer + offer_price_cents
Quantity 1–20 per line; item note max 200 characters
Phone: Kosovo only, 9 digits, prefix 043/044/045/048/049 (src/lib/telefoni-kosoves.ts)
Delivery requires a map point inside Kosovo or a written address (at least 5 characters)
A closed restaurant cannot receive orders
Checkout keeps its idempotency_key
Password reset uses an emailed code (OTP), no deep link; sign-up has no email confirmation
8. Design and UI
App name "Porosia"; brand #F2600C (logo, icons, decoration), buttons and orange text primaryStrong #C2470A (dark: #FF8A45), error/accent #C6281C; logo assets/images/logo.png (AppLogo)
Colors, spacing, radius and typography come from src/theme/. No hardcoded colors on screens; check light and dark
Every data screen has loading, empty, error and offline states (reuse the components in src/components/ui)
Respect safe areas and the keyboard (EkraniMeTastiere, EkraniListaMeTastiere)
All UI text is in standard Albanian. Database values, table and column names stay in English
9. Data and security
Tables: profiles, products, orders, order_items, restaurant_settings, courier_locations, push_tokens, notifications
RLS stays enabled on every table
Orders and their status change only through RPC functions
The customer's phone, address and location are visible to the customer, the admin, and the courier after claiming
Courier location is visible to the customer only during on_the_way and is deleted when the order ends
No personal data in push notification text
The app uses only the publishable key. Never put a service_role key or other secret in code or Git; never print .env values
App variables (.env.local): EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_KEY, EXPO_PUBLIC_GEOAPIFY_API_KEY. For EAS builds set them with eas env. Edge Function secrets live only in the Supabase Dashboard
SQL
All migrations listed in supabase/README.md (1–33) have been run on the live project (owner, 29 Dec 2026)
The agent NEVER runs SQL. It writes a new file, says where it goes in the order, and the owner runs it
Do not edit or re-run old migrations blindly; add a new one and update supabase/README.md
10. Build and test
Test on a real phone: iPhone with Expo Go (SDK 58). Remote push does not work in Expo Go
Release target: Android APK (preview profile in eas.json), package com.artiola.porosia; production builds an AAB
No iOS store release and no EAS Update
Never create or edit ios/ or android/ by hand
Integration test: node --env-file=.env.test.local scripts/test-porosi-integration.mjs
Privacy page: docs/privatesia.html, URL in src/config/legal.ts. Do not move or delete it
11. How to work
Read the related code first. For a large change, give a short plan and wait for approval
Small, focused changes. No unneeded features, files or packages
Do not delete files without listing them and getting approval
Both students may work on any part. Before editing, check git status and do not overwrite uncommitted or recent work of the other person
Main branch: master. Task branches: <name>/<task>-<description>, e.g. artiola/a13-rregullimet
No commit, push or merge without explicit permission given after the owner has reviewed the changes
Declare AI use in every commit message, e.g. Fix checkout error — AI: Cursor, diagnosis and fix
12. Definition of done
npm run typecheck and npm run lint pass
Loading, empty and error states are handled
Nothing outside the task changed
Final report in standard Albanian:
What changed (files)
How to test it on the phone
typecheck / lint result
What is left, including SQL or Dashboard steps the owner must do
Proposed git commands and commit message

Never say something works if you did not verify it.

13. Known open issues
Courier list: src/lib/couriers-admin.ts reads profiles directly; it must use list_couriers()
set_user_role has two different signatures in the SQL files; the app calls p_email / p_role. Verify the live function before touching it
Play Console account and publication are not done yet
14. Watch out for

(Not yet confirmed as repeated mistakes. Add real ones here as they happen.)

Outdated docs used as truth
Wrong SQL order or conflicting function signatures
Old Expo APIs written from memory