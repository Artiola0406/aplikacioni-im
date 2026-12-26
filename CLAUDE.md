# CLAUDE.md — Porosia

@AGENTS.md

AGENTS.md (imported above) holds the project rules: scope, stack, commands, roles, order flow, business rules, security, git workflow and definition of done. This file adds what it does not cover: where things are, and the code style to follow. Do not copy rules between the two files.

The owner wants **one code style through the whole project**. Before writing a file, open the closest existing one and match it. Where the code is mixed, follow "Mixed today" below.

## Where things are

| Need | Look in |
|---|---|
| Provider order, root stack | `src/app/_layout.tsx` (Sesioni → Profile → Push → Njoftimet → RestaurantSettings → Cart → Toast) |
| Role guards | `src/app/(admin)/_layout.tsx`, `src/app/(courier)/_layout.tsx` |
| Redirect after login | `src/lib/auth-routes.ts`, `src/components/PostLoginRedirect.tsx` |
| Session and auth calls | `src/auth/sesioni.tsx`, `src/auth/hyrja.ts` |
| Orders, statuses | `src/lib/orders.ts`, `src/lib/order-status.ts` |
| Products | `src/lib/products.ts`, `src/types/product.ts` |
| Courier, tracking | `src/lib/courier.ts`, `src/hooks/useCourierTracking.ts`, `src/hooks/useKlientiGjurmimKorrieri.ts` |
| Couriers (admin) | `src/lib/couriers-admin.ts` |
| Map, geocoding, GPS | `src/components/harta/`, `src/components/lokacioni/`, `src/lib/lokacioni/` |
| Notifications | `src/lib/njoftimet/`, `src/components/njoftimet/`, `src/context/njoftimet-context.tsx`, `supabase/functions/send-push/` |
| Cart (reducer + AsyncStorage) | `src/context/cart-context.tsx` |
| Shared UI | `src/components/ui/` (import from `@/components/ui`) |
| SQL order and purpose | `supabase/README.md` |

`src/auth/` has both `hyrja.ts` (auth functions) and `hyrja.tsx` (login form). `@/auth/hyrja` means the functions; the form is imported as `@/auth/hyrja.tsx`.

## Code style

There is no Prettier config, so match this by hand.

**Format:** 2 spaces, single quotes (double in JSX attributes), semicolons, trailing commas in multi-line objects, arrays and imports but not in function parameters. Single arrow parameters have no parentheses: `item => item.id`. Files use CRLF line endings.

**Imports:** packages first, blank line, then `@/` imports. Use `./` only for files in the same folder. Types use `import type { X }` or inline `type X`.

**TypeScript:** `type`, not `interface`. No `any`. Component props are a local `type Props`. Exported functions in `src/lib` and `src/auth` declare their return type. Database rows keep snake_case (`OrderRow.total_cents`); app models use camelCase (`Product.priceCents`) and are converted by a mapper such as `productRowToMenuItem`. Constants are UPPER_SNAKE with the unit in the name: `POLL_MS`, `MINIMUM_ORDER_CENTS`.

**Files:** components `PascalCase.tsx`; `src/lib` and `src/context` files kebab-case; routes lowercase, mostly Albanian (`zgjedh-lokacionin.tsx`).

**Components:** `export default function Name()`; screens end in `Screen`, layouts in `Layout`. Contexts export a named `XProvider` and a `useX` hook that throws when used outside the provider.

**Language:** all UI text and code comments are in Albanian with ë and ç. Identifiers are mixed: English in screens, UI components and order/product code; Albanian in auth, `njoftimet`, `lokacioni` and phone code. Follow the file you are in. Comments are rare and short, `/** ... */` above an export when the reason is not obvious.

### Data functions (`src/lib`)

They do not throw for expected failures. They return a union with `ok`, and the error is Albanian text ready to show:

```ts
export async function cancelMyOrder(id: string): Promise<OrderActionResult> {
  const { data, error } = await supabase.rpc('cancel_my_order', { p_order_id: id });
  if (error) {
    regjistroGabiminSupabaseDev('cancel_my_order', error);
    return { ok: false, error: shnderrOGabiminPostgres(error.message) };
  }
  if (!data) return { ok: false, error: 'Porosia nuk u anulua.' };
  return { ok: true, orderId: String(data) };
}
```

- Translate errors with `src/lib/supabase-errors.ts`; never show a raw English error.
- Log only in development (`regjistroGabiminSupabaseDev` or `if (__DEV__) console.warn`).
- RPC parameters start with `p_`.

### Screens

- State: `loading`, `refreshing`, `error: string | null`, plus the data. Render in the order loading → error → list, with the empty state in `ListEmptyComponent`.
- Screens that reload on focus use `useFocusEffect` with `focusedRef` and `requestIdRef`, so late responses are ignored. Copy `src/app/(tabs)/orders/index.tsx`.
- Realtime falls back to polling every `POLL_MS`, and both are cleaned up on blur. Copy `src/app/(admin)/(panel)/orders.tsx`.
- One-time loads in `useEffect` use a local `active` / `aktiv` flag.
- Unawaited promises get `void`: `void loadOrders(true)`.
- Block double submits with a `saving` / `submitting` state (checkout also uses a ref).
- Use `Alert.alert` for confirmations and failed actions; the destructive button is `style: 'destructive'`.
- Conditional JSX is `condition ? <X /> : null`.
- Navigate with `router` from `expo-router`; cast dynamic string paths `as Href`.

### Styling

- `const styles = StyleSheet.create({...})` at the bottom of the file, for layout only.
- Colors are applied inline from the theme: `style={[styles.title, { color: theme.text }]}` with `const theme = useTheme()`.
- Use `spacing`, `radius`, `typography`, `shadows` from `@/theme`.
- Icons are `Ionicons` from `@expo/vector-icons`. Icon-only buttons need an Albanian `accessibilityLabel`.

### SQL (`supabase/migrations/`)

- Lowercase SQL, Albanian snake_case file names, and a header comment that says what the file does and after which file it runs. Write it to be idempotent.
- RPC functions: `security definer`, `set search_path = public`, `p_` parameters, `v_` variables, a role check first, then explicit grants.
- Errors are Albanian text or an UPPER_SNAKE code mapped to Albanian in the app (see `mapSetUserRoleError`).

## Mixed today — use this for new code

Do not rewrite old code only for this; fix it when the task already touches it.

| Topic | In the code | For new code |
|---|---|---|
| Price text | `formatEuro` from `@/lib` gives `5.00 €`; `formatMoney` from `@/config/restaurant` gives `€5.00` | `formatEuro` |
| Failure field | `error` in orders, courier, auth; `message` in products, restaurant, couriers-admin | `error`; in an existing file keep that file's field |
| Hook files | `use-profile.ts` and `useCourierTracking.ts` | `useName.ts` |
| Network state | `useNetworkState` (NetInfo) in screens; `useConnectivity` (expo-network) in the map | `useNetworkState` |
| Font weight | `'700'` and `typography.weight.bold` | `typography.weight.*` |
| Theme hook | `useTheme`; `useAppTheme` only in `home.tsx` | `useTheme` |
| Error / empty state | Older screens still use `ErrorState`, `LoadingState` | `StateView` with an action; `Skeleton` or `LoadingState` with a label while loading; stale data stays on screen with a `Banner` retry. All from `@/components/ui` |
| Motion | `Skeleton` asks `AccessibilityInfo` itself | `useReduceMotion` from `@/hooks/useReduceMotion` |
| Supabase calls | Some screens query directly | A function in `src/lib`; Realtime channels may stay in the screen or hook |

## Checks

- `npm run lint` also runs `check:assets`, which requires `assets/images/logo.png` and a `.webp` plus `-thumb.webp` for each listed product photo.
- There are no unit tests. The integration script creates real orders with test accounts and briefly closes the restaurant, so run it only when the owner asks.
- `docs/projekti/DOKUMENTIM-J6.md` and `HARTA.md` are historical. The code and AGENTS.md win.
