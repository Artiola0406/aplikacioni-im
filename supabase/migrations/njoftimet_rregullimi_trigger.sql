-- Rregullim: trigger i njoftimeve pas INSERT te orders duhet RETURN new.
-- Ekzekuto në Supabase SQL Editor (idempotent).

create or replace function public.njoftim_trg_order_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kod text;
  v_total text;
  v_lloji text;
begin
  v_kod := public.njoftim_kodi_porosise(new.id);
  v_total := public.njoftim_format_total(new.total_cents);
  v_lloji := public.njoftim_fulfillment_label(new.fulfillment_type);

  perform public.njofto_rolin(
    'restaurant_admin',
    'order_new',
    'Porosi e re ' || v_kod,
    'Totali: ' || v_total || ' · ' || v_lloji,
    public.njoftim_pakodata(new.id, 'order_new', new.status),
    new.id,
    'porosi-te-reja',
    new.id::text || ':insert'
  );

  return new;
exception
  when others then
    raise warning 'njoftim_trg_order_insert (order %): %', new.id, sqlerrm;
    return new;
end;
$$;