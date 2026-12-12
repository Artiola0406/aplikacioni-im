-- Seed i menysë Porosia. Ekzekutoje manualisht në Supabase SQL Editor.
-- Pastrimi është i qëllimshëm: ky seed zëvendëson të gjitha porositë dhe produktet.
begin;

delete from public.orders;
delete from public.products;

create temporary table porosia_menu_seed (
  name text not null,
  description text not null,
  ingredients text,
  price_cents integer not null,
  category text not null,
  image_url text,
  is_available boolean not null,
  is_offer boolean not null,
  offer_price_cents integer
) on commit drop;

insert into pg_temp.porosia_menu_seed (
  name,
  description,
  ingredients,
  price_cents,
  category,
  image_url,
  is_available,
  is_offer,
  offer_price_cents
)
values
  (
    'Pizza Margherita',
    'Pizza klasike me salcë domatesh dhe mozzarella të shkrirë.',
    'Brumë, salcë domatesh, mozzarella, borzilok',
    550,
    'Pizza',
    null,
    true,
    false,
    null
  ),
  (
    'Pizza Pepperoni',
    'Pizza me feta pepperoni pikante dhe shumë djathë.',
    'Brumë, salcë domatesh, mozzarella, pepperoni',
    700,
    'Pizza',
    null,
    true,
    true,
    600
  ),
  (
    'Cheeseburger Klasik',
    'Burger viçi i pjekur në skarë me djathë çedar, sallatë dhe domate.',
    'Bukë me susam, mish viçi, çedar, marule, domate, turshi',
    550,
    'Burger',
    null,
    true,
    false,
    null
  ),
  (
    'Burger Pule Krokant',
    'Fileto pule e skuqur krokante me sallatë dhe salcë të lehtë.',
    'Bukë, fileto pule, marule, salcë kremoze',
    600,
    'Burger',
    null,
    true,
    false,
    null
  ),
  (
    'Sallatë Cezar',
    'Sallatë me pulë të pjekur, parmixhano dhe krutona.',
    'Marule romane, pulë, parmixhano, krutona, salcë Cezar',
    500,
    'Sallata',
    null,
    true,
    false,
    null
  ),
  (
    'Sallatë Greke',
    'Sallatë e freskët me djathë feta dhe ullinj.',
    'Domate, kastravec, qepë, ullinj, djathë feta, vaj ulliri',
    450,
    'Sallata',
    null,
    true,
    false,
    null
  ),
  (
    'Coca-Cola 0.5 L',
    'Pije e gazuar e ftohtë.',
    null,
    150,
    'Pije',
    null,
    true,
    false,
    null
  ),
  (
    'Limonadë shtëpie',
    'Limonadë e freskët me limon dhe nenexhik.',
    'Limon, nenexhik, sheqer, ujë',
    200,
    'Pije',
    null,
    true,
    false,
    null
  ),
  (
    'Tiramisu',
    'Ëmbëlsirë me kafe dhe krem mascarpone.',
    'Biskota, kafe, mascarpone, kakao',
    350,
    'Ëmbëlsira',
    null,
    true,
    true,
    300
  ),
  (
    'Pallaçinke me Nutella',
    'Pallaçinke të buta me Nutella dhe banane.',
    'Miell, qumësht, vezë, Nutella, banane',
    300,
    'Ëmbëlsira',
    null,
    true,
    false,
    null
  );

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'products'
      and column_name = 'price'
  ) then
    insert into public.products (
      name,
      description,
      ingredients,
      price_cents,
      category,
      image_url,
      is_available,
      is_offer,
      offer_price_cents,
      price
    )
    select
      name,
      description,
      ingredients,
      price_cents,
      category,
      image_url,
      is_available,
      is_offer,
      offer_price_cents,
      price_cents::numeric / 100
    from pg_temp.porosia_menu_seed;
  else
    insert into public.products (
      name,
      description,
      ingredients,
      price_cents,
      category,
      image_url,
      is_available,
      is_offer,
      offer_price_cents
    )
    select
      name,
      description,
      ingredients,
      price_cents,
      category,
      image_url,
      is_available,
      is_offer,
      offer_price_cents
    from pg_temp.porosia_menu_seed;
  end if;
end;
$$;

commit;

-- Ekzekutoje veçmas pasi migrimi A2c të jetë aplikuar:
-- alter table public.products drop column if exists price;
