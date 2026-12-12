# Supabase në këtë projekt

Ky folder mban **skedarë reference dhe audit** për databazën. Migrimet **nuk** ekzekutohen automatikisht nga repo-ja.

## Variabla mjedisi (aplikacioni)

Vendos në `.env.local` (jashtë Git):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_KEY` (publishable / anon — jo service role)

## Auditimi cloud dhe migrimi A1

1. Hap [Supabase Dashboard](https://supabase.com/dashboard) → projekti yt.
2. Në **SQL Editor**, ekzekuto fillimisht [`dashboard-audit.sql`](dashboard-audit.sql), pastaj [`a1-cloud-audit.sql`](a1-cloud-audit.sql). Të dyja janë vetëm-lexim.
3. Rishiko rezultatet përpara se të ekzekutosh [`20261212_a1_baza.sql`](migrations/20261212_a1_baza.sql). Mos ekzekuto migrimet historike fazë pas faze ose seed-in e arkivuar.

## Dokumentacion i vjetër J6

SQL origjinale J6 (`supabase/j6/*.sql`) **nuk** janë në këtë repo; përshkrimi mbetet në [`DOKUMENTIM-J6.md`](../DOKUMENTIM-J6.md). Mos supozo që policy-t J6 janë aplikuar në cloud.

## Migrimet (Faza 3)

Skedarët e reja do të shtohen në [`migrations/`](migrations/). Ekzekutimi vetëm me miratim të ekipit dhe pas review të RLS (menu publike, porosi vetëm për përdorues të kyçur).