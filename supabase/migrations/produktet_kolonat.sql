-- Faza 3 — products: kolona minimale për menu publike
-- Nëse tabela nuk ekziston, krijohet; nëse ekziston (J6), shtohen kolonat që mungojnë.

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(10, 2) not null check (price > 0),
  category text,
  is_available boolean not null default true,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products add column if not exists description text;
alter table public.products add column if not exists price numeric(10, 2);
alter table public.products add column if not exists category text;
alter table public.products add column if not exists is_available boolean not null default true;
alter table public.products add column if not exists image_url text;
alter table public.products add column if not exists created_at timestamptz not null default now();
alter table public.products add column if not exists updated_at timestamptz not null default now();

comment on column public.products.image_url is 'URL imazhi produktit (opsional).';
comment on table public.products is 'Menu publike e restorantit të vetëm; pronari_id J6 (nëse ekziston) nuk përdoret nga app Faza 3.';

create or replace function public.set_products_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row
  execute function public.set_products_updated_at();