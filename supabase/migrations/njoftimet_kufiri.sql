-- Njoftimet — çdo përdorues mban më së shumti 50; kur vjen një i ri, fshihet më i vjetri.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS profilet_politika_e_perditesimit.sql (31).

create or replace function public.njoftim_kufizo_numrin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.notifications
  where id in (
    select n.id
    from public.notifications n
    where n.user_id = new.user_id
    order by n.created_at desc, n.id desc
    offset 50
  );

  return null;
exception
  when others then
    -- Pastrimi nuk guxon ta ndalë porosinë që e krijoi njoftimin.
    raise warning 'njoftim_kufizo_numrin: %', sqlerrm;
    return null;
end;
$$;

revoke all on function public.njoftim_kufizo_numrin() from public, anon, authenticated;

drop trigger if exists njoftimet_kufiri on public.notifications;

create trigger njoftimet_kufiri
  after insert on public.notifications
  for each row execute function public.njoftim_kufizo_numrin();

-- Njëherë: pastro njoftimet që tashmë e kalojnë kufirin.
delete from public.notifications
where id in (
  select t.id
  from (
    select id, row_number() over (partition by user_id order by created_at desc, id desc) as rendi
    from public.notifications
  ) t
  where t.rendi > 50
);
