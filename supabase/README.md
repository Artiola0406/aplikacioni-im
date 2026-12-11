# Supabase në këtë projekt

Ky folder mban **skedarë reference dhe audit** për databazën. Migrimet **nuk** ekzekutohen automatikisht nga repo-ja.

## Variabla mjedisi (aplikacioni)

Vendos në `.env.local` (jashtë Git):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_KEY` (publishable / anon — jo service role)

## Verifikim i gjendjes në cloud

1. Hap [Supabase Dashboard](https://supabase.com/dashboard) → projekti yt.
2. Ekzekuto në **SQL Editor** skedarin [`dashboard-audit.sql`](dashboard-audit.sql) (vetëm lexim).
3. Ruaj rezultatet (tabela, RLS, kolona `pronari_id` nëse ekziston).
4. Auth → sigurohu që konfirmimi i emailit përputhet me rrjedhën e aplikacionit.

## Migrimet

Migrimet ruhen në [`migrations/`](migrations/). Ekzekuto Phase 3, pastaj Phase 4 dhe më pas Phase 5 sipas dokumentimit të secilit folder. Mos supozo që një migrim është aplikuar në cloud vetëm sepse ekziston në repo.