# Supabase në këtë projekt

Ky folder mban **skedarë reference dhe audit** për databazën. Migrimet **nuk** ekzekutohen automatikisht nga repo-ja.

## Variabla mjedisi (aplikacioni)

Vendos në `.env.local` (jashtë Git):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_KEY` (publishable / anon — jo service role)

## Verifikim i gjendjes në cloud (e detyrueshme para Fazës 3)

1. Hap [Supabase Dashboard](https://supabase.com/dashboard) → projekti yt.
2. Ekzekuto në **SQL Editor** skedarin [`dashboard-audit.sql`](dashboard-audit.sql) (vetëm lexim).
3. Ruaj rezultatet (tabela, RLS, kolona `pronari_id` nëse ekziston).
4. Auth → sigurohu që konfirmimi i emailit përputhet me nevojën e kursit (shih `DOKUMENTIM-J6.md`).

## Dokumentacion i vjetër J6

SQL origjinale J6 (`supabase/j6/*.sql`) **nuk** janë në këtë repo; përshkrimi mbetet në [`DOKUMENTIM-J6.md`](../DOKUMENTIM-J6.md). Mos supozo që policy-t J6 janë aplikuar në cloud.

## Migrimet (Faza 3)

Skedarët e reja do të shtohen në [`migrations/`](migrations/). Ekzekutimi vetëm me miratim të ekipit dhe pas review të RLS (menu publike, porosi vetëm për përdorues të kyçur).