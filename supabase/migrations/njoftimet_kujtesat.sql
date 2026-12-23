-- Njoftimet (N2) — kujtesat e vonuara (pg_cron): porosi në pritje / gati pa korrier.
-- Idempotent. Ekzekuto në Supabase SQL Editor PAS supabase/migrations/njoftimet_tabelat.sql dhe njoftimet_trigger.sql.
-- MOS ekzekuto nga aplikacioni.
-- Përdor krijo_njoftim / njofto_rolin dhe dedupe_key që çdo kujtesë të dërgohet vetëm një herë për porosi (për marrës).
-- Pa PII në data — vetëm orderId, type, status.

-- ---------------------------------------------------------------------------
-- 0) pg_cron
-- ---------------------------------------------------------------------------
-- Nëse CREATE EXTENSION dështon: Supabase Dashboard → Database → Extensions → kërko «pg_cron» → Enable.
-- Pastaj riekekzekuto vetëm seksionin e job-ave (ose të gjithë skedarin).
do $pg_cron_ext$
begin
  create extension if not exists pg_cron;
exception
  when insufficient_privilege then
    raise notice
      'Mungon privilegji për pg_cron. Aktivizoje nga Dashboard (Database → Extensions → pg_cron), pastaj riekekzekuto.';
  when undefined_file then
    raise notice
      'Shtesa pg_cron nuk është e disponueshme në këtë projekt. Aktivizoje nga Dashboard (Database → Extensions).';
  when others then
    raise notice 'pg_cron: % — kontrollo Extensions në Dashboard.', sqlerrm;
end;
$pg_cron_ext$;

-- ---------------------------------------------------------------------------
-- 1) Funksion: skanon porositë dhe krijon njoftime (çdo minutë nga cron)
-- ---------------------------------------------------------------------------
create or replace function public.njoftim_ekzekuto_kujtesat_porosive()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_kod text;
  v_dedupe text;
  v_data jsonb;
begin
  -- (a) Në pritje > 5 min → admin
  for v_order in
    select o.id, o.status
    from public.orders o
    where o.status = 'pending'
      and o.updated_at < now() - interval '5 minutes'
  loop
    begin
      v_kod := public.njoftim_kodi_porosise(v_order.id);
      v_dedupe := v_order.id::text || ':reminder_pending';
      v_data := public.njoftim_pakodata(v_order.id, 'order_reminder_pending', v_order.status);

      perform public.njofto_rolin(
        'restaurant_admin',
        'order_reminder_pending',
        'Kujtesë: porosi në pritje ' || v_kod,
        'Porosia pret veprim më shumë se 5 minuta.',
        v_data,
        v_order.id,
        'porosi-te-reja',
        v_dedupe
      );
    exception
      when others then
        raise warning 'njoftim_ekzekuto_kujtesat: pending %: %', v_order.id, sqlerrm;
    end;
  end loop;

  -- (b) Gati për dërgesë, pa korrier > 5 min → admin + korrierë (vetëm delivery)
  for v_order in
    select o.id, o.status
    from public.orders o
    where o.status = 'ready_for_delivery'
      and o.fulfillment_type = 'delivery'
      and o.courier_id is null
      and o.updated_at < now() - interval '5 minutes'
  loop
    begin
      v_kod := public.njoftim_kodi_porosise(v_order.id);
      v_dedupe := v_order.id::text || ':reminder_ready_no_courier';
      v_data := public.njoftim_pakodata(v_order.id, 'order_reminder_ready_no_courier', v_order.status);

      perform public.njofto_rolin(
        'restaurant_admin',
        'order_reminder_ready_no_courier',
        'Kujtesë: pa korrier ' || v_kod,
        'Porosia është gati por nuk është marrë nga korrieri më shumë se 5 minuta.',
        v_data,
        v_order.id,
        'porosi-te-reja',
        v_dedupe
      );

      perform public.njofto_rolin(
        'driver',
        'order_reminder_ready_no_courier',
        'Kujtesë: dërgesë në pritje ' || v_kod,
        'Porosi e gatshme pret marrjen nga paneli i korrierit.',
        v_data,
        v_order.id,
        'dergesa',
        v_dedupe
      );
    exception
      when others then
        raise warning 'njoftim_ekzekuto_kujtesat: ready_no_courier %: %', v_order.id, sqlerrm;
    end;
  end loop;
exception
  when others then
    raise warning 'njoftim_ekzekuto_kujtesat_porosive: %', sqlerrm;
end;
$$;

revoke all on function public.njoftim_ekzekuto_kujtesat_porosive() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) Funksion: fshin njoftimet më të vjetra se 30 ditë (job ditor)
-- ---------------------------------------------------------------------------
create or replace function public.njoftim_pastro_te_vjetrat()
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted bigint;
begin
  delete from public.notifications
  where created_at < now() - interval '30 days';

  get diagnostics v_deleted = row_count;
  return v_deleted;
exception
  when others then
    raise warning 'njoftim_pastro_te_vjetrat: %', sqlerrm;
    return 0;
end;
$$;

revoke all on function public.njoftim_pastro_te_vjetrat() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) Job-et cron (idempotent: hiq sipas emrit, pastaj riplanifiko)
-- ---------------------------------------------------------------------------
do $cron_jobs$
declare
  v_jobid bigint;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    raise notice 'pg_cron nuk është aktiv — job-et nuk u planifikuan. Aktivizo Extensions, pastaj riekekzekuto këtë bllok.';
    return;
  end if;

  for v_jobid in
    select j.jobid
    from cron.job j
    where j.jobname in ('njoftimet_kujtesat_minute', 'njoftimet_pastrim_ditor')
  loop
    perform cron.unschedule(v_jobid);
  end loop;

  perform cron.schedule(
    'njoftimet_kujtesat_minute',
    '* * * * *',
    $$select public.njoftim_ekzekuto_kujtesat_porosive();$$
  );

  perform cron.schedule(
    'njoftimet_pastrim_ditor',
    '15 3 * * *',
    $$select public.njoftim_pastro_te_vjetrat();$$
  );
end;
$cron_jobs$;

-- ---------------------------------------------------------------------------
-- Verifikim (pas ekzekutimit)
-- ---------------------------------------------------------------------------
select extname, extversion
from pg_extension
where extname = 'pg_cron';

select
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as args,
  p.prosecdef as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('njoftim_ekzekuto_kujtesat_porosive', 'njoftim_pastro_te_vjetrat')
order by p.proname;

select jobid, jobname, schedule, command, active, database
from cron.job
where jobname in ('njoftimet_kujtesat_minute', 'njoftimet_pastrim_ditor')
order by jobname;

-- ---------------------------------------------------------------------------
-- Rollback (vetëm nëse hiqen kujtesat; mos prek njoftimet_tabelat.sql / njoftimet_trigger.sql)
-- ---------------------------------------------------------------------------
/*
select cron.unschedule(j.jobid)
from cron.job j
where j.jobname in ('njoftimet_kujtesat_minute', 'njoftimet_pastrim_ditor');

drop function if exists public.njoftim_pastro_te_vjetrat();
drop function if exists public.njoftim_ekzekuto_kujtesat_porosive();
*/