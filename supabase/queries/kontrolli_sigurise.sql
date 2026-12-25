-- Kontrolli i sigurisë në databazën live. VETËM LEXIM: nuk ndryshon asgjë.
-- Ekzekuto në Supabase SQL Editor pas migrimit 31. Rreshtat me probleme dalin të parët.
-- ne_rregull = false duhet shqyrtuar; null = vetëm informacion.
-- Nuk shfaq përkufizimin e webhook-ut, sepse ai përmban sekretin.

with tabelat(emri) as (
  values ('profiles'), ('products'), ('orders'), ('order_items'), ('restaurant_settings'),
    ('courier_locations'), ('push_tokens'), ('notifications')
),
kontrollet(grupi, objekti, rezultati, ne_rregull) as (

  select '1. RLS', t.emri,
    case
      when c.oid is null then 'tabela mungon'
      when c.relrowsecurity then 'aktiv'
      else 'JOAKTIV'
    end,
    coalesce(c.relrowsecurity, false)
  from tabelat t
  left join pg_catalog.pg_class c on c.oid = to_regclass('public.' || t.emri)

  union all

  -- Porositë ndryshohen vetëm me RPC; anon nuk shkruan askund.
  select '2. Shkrimi direkt', r.roli || ' → ' || t.emri,
    coalesce(string_agg(p.veprimi, ', '), 'asnjë'),
    case
      when r.roli = 'anon' then count(p.veprimi) = 0
      when t.emri in ('orders', 'order_items') then count(p.veprimi) = 0
    end
  from tabelat t
  cross join (values ('anon'), ('authenticated')) as r(roli)
  left join lateral (
    select v.veprimi
    from (values ('INSERT'), ('UPDATE'), ('DELETE')) as v(veprimi)
    where has_table_privilege(r.roli, to_regclass('public.' || t.emri), v.veprimi)
      -- Për anon llogaritet vetëm kur edhe një politikë RLS e lejon.
      and (
        r.roli = 'authenticated'
        or exists (
          select 1
          from pg_catalog.pg_policies pp
          where pp.schemaname = 'public'
            and pp.tablename = t.emri
            and pp.cmd in (v.veprimi, 'ALL')
            and pp.roles && array['anon', 'public']::name[]
        )
      )
  ) p on true
  group by r.roli, t.emri

  union all

  -- Përdoruesi nuk e ndryshon dot rolin e vet, as me leje kolone.
  select '2. Shkrimi direkt', 'authenticated → profiles.role',
    case when has_column_privilege('authenticated', a.attrelid, a.attnum, 'UPDATE')
      then 'UPDATE' else 'asnjë' end,
    not has_column_privilege('authenticated', a.attrelid, a.attnum, 'UPDATE')
  from pg_catalog.pg_attribute a
  where a.attrelid = to_regclass('public.profiles')
    and a.attname = 'role'

  union all

  -- Politika që lexon tabelën e vet jep «infinite recursion».
  select '3. Rekursioni', pp.tablename || '.' || pp.policyname,
    'politika lexon tabelën e vet',
    false
  from pg_catalog.pg_policies pp
  where pp.schemaname = 'public'
    and coalesce(pp.qual, '') || ' ' || coalesce(pp.with_check, '')
      ~* ('(from|join)\s+(public\.)?' || pp.tablename || '\M')

  union all

  select '3. Politikat', pp.tablename || '.' || pp.policyname,
    pp.cmd || ' për ' || array_to_string(pp.roles, ', '),
    null::boolean
  from pg_catalog.pg_policies pp
  where pp.schemaname = 'public'

  union all

  -- Funksionet që anon mund t'i thërrasë: vetëm ato që nuk ndryshojnë të dhëna janë në rregull.
  select '4. RPC për anon', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
    case when p.provolatile = 'v' then 'mund të ndryshojë të dhëna' else 'vetëm lexim' end,
    p.provolatile <> 'v'
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prorettype <> 'pg_catalog.trigger'::regtype
    and has_function_privilege('anon', p.oid, 'execute')

  union all

  select '5. search_path', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
    'security definer pa search_path',
    false
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prosecdef
    and not exists (
      select 1 from unnest(p.proconfig) as k(vlera) where k.vlera like 'search_path=%'
    )

  union all

  -- Pritet një version me p_email / p_role (AGENTS.md, çështja e hapur).
  select '6. set_user_role',
    'set_user_role(' || pg_get_function_identity_arguments(p.oid) || ')',
    'versioni në live',
    pg_get_function_identity_arguments(p.oid) like '%p_email%'
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = 'set_user_role'

  union all

  select '7. Migrimet', m.emri, case when m.gjendet then 'gjendet' else 'MUNGON' end, m.gjendet
  from (
    select '26: mbrojtja e korrierit aktiv' as emri,
      (select count(*) = 2 from pg_catalog.pg_trigger
        where tgname like 'profiles_mbro_korrierin_%') as gjendet
    union all
    select '27: register_push_token', to_regprocedure('public.register_push_token(text,text,text)') is not null
    union all
    select '28: kufijtë e porosive',
      exists (select 1 from pg_catalog.pg_trigger where tgname = 'orders_kontrollo_kufijte_trg')
    union all
    select '29: afati 24-orësh i korrierit',
      exists (
        select 1 from pg_catalog.pg_policies
        where schemaname = 'public'
          and policyname = 'orders_select_courier_claimed'
          and qual like '%24:00:00%'
      )
  ) m

  union all

  -- Gjurmimi: pa këto korrieri nuk e ruan pozicionin ose klienti nuk e sheh.
  select '7. Gjurmimi', 'leja ' || v.veprimi || ' te courier_locations',
    case when g.ka then 'gjendet' else 'MUNGON' end,
    g.ka
  from (values ('SELECT'), ('INSERT'), ('UPDATE')) as v(veprimi)
  cross join lateral (
    select coalesce(
      has_table_privilege('authenticated', to_regclass('public.courier_locations'), v.veprimi),
      false
    ) as ka
  ) g

  union all

  select '7. Gjurmimi', 'politika ' || e.emri,
    case when pp.policyname is null then 'MUNGON' else 'gjendet' end,
    pp.policyname is not null
  from (values
    ('courier_locations_select_customer'), ('courier_locations_select_admin'),
    ('courier_locations_select_courier'), ('courier_locations_insert_courier'),
    ('courier_locations_update_courier')
  ) as e(emri)
  left join pg_catalog.pg_policies pp
    on pp.schemaname = 'public'
    and pp.tablename = 'courier_locations'
    and pp.policyname = e.emri

  union all

  select '7. Migrimet', '30: fshirja e lokacionit në fund të porosisë',
    case when count(*) = 1 then 'gjendet' else 'MUNGON' end,
    count(*) = 1
  from pg_catalog.pg_trigger
  where tgname = 'orders_clear_courier_location_trg'

  union all

  select '8. Webhook', 'trigger mbi notifications që thërret send-push',
    count(*)::text,
    count(*) = 1
  from pg_catalog.pg_trigger tg
  join pg_catalog.pg_proc p on p.oid = tg.tgfoid
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where tg.tgrelid = to_regclass('public.notifications')
    and n.nspname = 'supabase_functions'
    and p.proname = 'http_request'

  union all

  select '9. pg_cron', 'shtesa për kujtesat',
    case when count(*) > 0 then 'aktive' else 'mungon' end,
    count(*) > 0
  from pg_catalog.pg_extension
  where extname = 'pg_cron'
)
select grupi, objekti, rezultati, ne_rregull
from kontrollet
order by ne_rregull asc nulls last, grupi, objekti;
