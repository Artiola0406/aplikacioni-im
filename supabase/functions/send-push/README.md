# send-push — Edge Function për Expo Push

Kjo funksion dëgjon **Database Webhook** kur futet një rresht i ri te `public.notifications`, lexon tokenët e marrësit dhe dërgon te **Expo Push API**. Nuk ekzekutohet nga aplikacioni mobil.

## Parakushte

1. Ke ekzekutuar në Supabase SQL Editor:
   - `supabase/migrations/njoftimet_tabelat.sql`
   - `supabase/migrations/njoftimet_trigger.sql`
2. Të paktën një përdorues ka rresht në `push_tokens` me `enabled = true` (nga aplikacioni në build production / development build, jo Expo Go për push të largët).
3. **Secret webhook** (`WEBHOOK_SECRET`): një varg i gjatë i rastësishëm (p.sh. 32+ karaktere) që e vendos te secrets i Edge Function dhe te header-i i webhook-it (shiko seksionin **b**).
4. (Opsionale) Token aksesi Expo: [expo.dev](https://expo.dev) → projekti → **Access tokens**, për `EXPO_ACCESS_TOKEN`.

---

## (a) Deploy i funksionit

### Mënyra 1 — Dashboard (rekomanduar për herën e parë)

1. Hap [Supabase Dashboard](https://supabase.com/dashboard) → projekti **Porosia**.
2. **Edge Functions** → **Create a new function** (ose hap `send-push` nëse ekziston).
3. Emri: `send-push`.
4. Kopjo **tërë** përmbajtjen e `index.ts` nga ky folder në editorin e Dashboard. Importi duhet të mbetet `npm:@supabase/supabase-js@2` (jo `@supabase/supabase-js` — bundler i Dashboard nuk e njeh alias-in lokal).
5. **Deploy**.
6. Te **Secrets** (ose Project Settings → Edge Functions → Secrets):
   - `WEBHOOK_SECRET` = vlera e fshehtë që do ta dërgosh edhe në header `x-webhook-secret` te webhook (e njëjta vlerë).
   - (Opsionale) `EXPO_ACCESS_TOKEN` = vlera nga expo.dev.  
   `SUPABASE_URL` dhe `SUPABASE_SERVICE_ROLE_KEY` vendosen automatikisht nga Supabase; mos i kopjo manualisht në repozitor.

### Mënyra 2 — Supabase CLI

Në rrënjën e projektit (ku është folderi `supabase/`):

```bash
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase functions deploy send-push
```

Secret i detyrueshëm për webhook + opsionale për Expo:

```bash
npx supabase secrets set WEBHOOK_SECRET=<varg_i_gjate_i_rrazesishme>
npx supabase secrets set EXPO_ACCESS_TOKEN=<tokeni_yt>
```

---

## (b) Database Webhook

1. Dashboard → **Database** → **Webhooks** → **Create a new webhook**.
2. **Name**: p.sh. `notifications-insert-send-push`.
3. **Table**: `notifications` (schema `public`).
4. **Events**: vetëm **Insert**.
5. **Webhook type**: **Supabase Edge Functions**.
6. **Edge Function**: `send-push`.
7. **Verify JWT** (ose **JWT verification**): **OFF** / **çaktivizuar** — autentifikimi bëhet me secret-in e përbashkët, jo me JWT të klientit.
8. Te **HTTP Headers** (ose **Headers** që webhook i dërgon funksionit), shto:
   - **Name**: `x-webhook-secret`
   - **Value**: e njëjta vlerë si secret-i `WEBHOOK_SECRET` te Edge Functions (mos e vendos në Git).
9. Ruaj. Çdo INSERT i suksesshëm te `notifications` thërret funksionin me payload `type`, `table`, `record`.

---

## (c) Test pa aplikacion (SQL + logs)

### 1. Gjej UUID të përdoruesit dhe tokenin

Në SQL Editor:

```sql
select p.id as user_id, pt.token
from public.profiles p
join public.push_tokens pt on pt.user_id = p.id and pt.enabled = true
limit 5;
```

Zgjidh një `user_id` me token të vërtetë (formati `ExponentPushToken[...]`).

### 2. Fut një njoftim test

```sql
insert into public.notifications (
  user_id,
  type,
  title,
  body,
  data,
  order_id,
  channel
)
values (
  '<USER_UUID>'::uuid,
  'test_push',
  'Titull test (vetëm për push)',
  'Trup test — nuk duhet në logs të funksionit.',
  jsonb_build_object('type', 'test_push'),
  null,
  'statusi-porosise'
)
returning id;
```

Webhook duhet të nisë `send-push` brenda pak sekondash.

### 3. Ku të shohësh rezultatin

- **Edge Functions** → `send-push` → **Logs**: duhet të shohësh një rresht JSON me **vetëm numra**, p.sh. `{"tokens":1,"ok":1,"errors":0,"removed":0}` — pa titull, trup apo token.
- **Invocations** / përgjigja e funksionit: i njëjti JSON (200 OK).
- Në telefon (me të njëjtin token): njoftim push nëse pajisja dhe build-i e mbështesin.
- Për detaje të tiketave Expo: [expo.dev/notifications](https://expo.dev/notifications) (shiko seksionin **d**).

Nëse `notifications_enabled = false` për atë përdorues, përgjigja përfshin `"skipped":"notifications_disabled"` dhe nuk dërgohet push.

---

## (d) Provë e një tokeni me expo.dev/notifications

1. Hap [https://expo.dev/notifications](https://expo.dev/notifications).
2. Ngjit **ExponentPushToken** nga `push_tokens.token` (ose nga log-i i dev në aplikacion).
3. **Title** / **Message**: tekst test.
4. **JSON Data** (opsionale), p.sh.:

```json
{
  "notificationId": "00000000-0000-0000-0000-000000000000",
  "type": "test_push"
}
```

5. Dërgo. Nëse tokeni është i vlefshëm, pajisja merr njoftimin; nëse jo, Expo tregon gabim **DeviceNotRegistered** — funksioni ynë e fshin atë token nga `push_tokens` vetëm për këtë gabim.

---

## Përgjigja e funksionit (përmbledhje)

| Fushë | Kuptimi |
|--------|---------|
| `tokens` | Sa token aktiv u lexuan |
| `ok` | Sa tiketa Expo `ok` |
| `errors` | Gabime Expo ose rrjeti (tokenët **nuk** fshihen për gabime të përkohshme) |
| `removed` | Sa token u fshin për `DeviceNotRegistered` |
| `skipped` | Arsye mosdërgimi (p.sh. `no_tokens`, `ignored_event`) |

| HTTP | `error` | Kuptimi |
|------|---------|---------|
| **500** | `config` | Mungon `WEBHOOK_SECRET`, ose `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` në mjedis |
| **401** | `unauthorized` | Header `x-webhook-secret` mungon ose nuk përputhet me `WEBHOOK_SECRET` |

Për **500** / konfigurim të gabuar, rregullo secrets dhe redeploy; webhook mund të riprovojë.

---

## Siguria

- Mos vendos `WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` ose `EXPO_ACCESS_TOKEN` në Git.
- Logs të funksionit: vetëm numra statistikorë, jo tekst njoftimi apo të dhëna personale.