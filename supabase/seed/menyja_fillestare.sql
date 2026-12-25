-- Phase 4 — Hapi 6: seed idempotent i menusë URBAN BITE
-- PARA EKZEKUTIMIT: zëvendëso VENDOS_EMAILIN_E_ADMINIT_KETU me emailin e llogarisë restaurant_admin.

-- Kolona vjen nga skema e vjetër J6 dhe mungon në databazë të re.
alter table public.products add column if not exists pronari_id uuid;

do $$
declare
  v_admin_id uuid;
  v_admin_email text := 'VENDOS_EMAILIN_E_ADMINIT_KETU';
begin
  select id into v_admin_id from auth.users where email = v_admin_email limit 1;

  if v_admin_id is null then
    raise notice 'Seed anuluar: nuk u gjet përdorues me email %. Krijo llogarinë dhe vendos rolin restaurant_admin në profiles.', v_admin_email;
    return;
  end if;

  insert into public.products (name, description, ingredients, price, category, image_url, is_available, pronari_id)
  select v.name, v.description, v.ingredients, v.price, v.category, v.image_url, true, v_admin_id
  from (
    values
      ('Pizza Margarita', 'Pizza klasike me bazë të freskët.', 'Salcë domate, mozzarella, borzilok, vaj ulliri', 4.50, 'PIZZA', 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=700&q=80'),
      ('Pizza Speciale', 'Pizza me mbushje të pasur për të gjithë familjen.', 'Salcë domate, mozzarella, sallam, kërpudha, paprika', 6.00, 'PIZZA', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80'),
      ('Pizza Pepperoni', 'Pizza me shije intensive dhe pikante.', 'Salcë domate, mozzarella, pepperoni', 6.00, 'PIZZA', 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=700&q=80'),
      ('Pizza Chicken', 'Pizza me pule të skuqur dhe salcë të butë.', 'Salcë domate, mozzarella, pule, qepë, speca', 6.00, 'PIZZA', 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=700&q=80'),
      ('Pizza Vegjetariane', 'Pizza e lehtë me perime të freskëta sezonale.', 'Salcë domate, mozzarella, kërpudha, ullinj, domate, speca', 5.00, 'PIZZA', 'https://images.unsplash.com/photo-1511689660979-10d002b8e0e5?auto=format&fit=crop&w=700&q=80'),
      ('Classic Beef Burger', 'Burger klasik me mish viçi të shijshëm.', 'Bukë brioche, mish viçi, sallatë, domate, kornishona', 4.00, 'BURGERS', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80'),
      ('Cheeseburger', 'Burger i pasur me djathë të shkrirë.', 'Mish viçi, djathë cheddar, sallatë, sos burger', 4.50, 'BURGERS', 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=700&q=80'),
      ('Chicken Burger', 'Burger me file pule të skuqur.', 'Bukë, pule crispy, sallatë, majonezë', 4.00, 'BURGERS', 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=700&q=80'),
      ('Double Beef Burger', 'Dy shtresa mishi për uragjerrës të vërtetë.', 'Dy biftekë viçi, djathë, qepë, sos special', 6.00, 'BURGERS', 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=700&q=80'),
      ('Crispy Chicken Burger', 'Pule extra crispy me shije pikante.', 'Pule crispy, sallatë kineze, sos i hidhur', 4.50, 'BURGERS', 'https://images.unsplash.com/photo-1626082927389-6dd097cdc6ec?auto=format&fit=crop&w=700&q=80'),
      ('Doner në Petë', 'Doner tradicional në petë të freskët.', 'Mish viçi/pule, sallatë, domate, salcë jogurti', 3.00, 'DONER', 'https://images.unsplash.com/photo-1529006557810-274dbbfd42cf?auto=format&fit=crop&w=700&q=80'),
      ('Doner në Bukë', 'Doner në bukë të butë me erëza.', 'Mish doner, bukë, perime, speca', 3.50, 'DONER', 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=700&q=80'),
      ('Doner Box', 'Porcion i madh doner me pomfrit dhe salcë.', 'Mish doner, pomfrit, salcë, perime', 5.00, 'DONER', 'https://images.unsplash.com/photo-1604908176997-125f25c6f3e1?auto=format&fit=crop&w=700&q=80'),
      ('Chicken Sandwich', 'Sandwich me pule të pjekur.', 'Pule, sallatë, domate, majonezë, bukë', 3.50, 'SANDWICH', 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=80'),
      ('Club Sandwich', 'Sandwich me tre shtresa dhe shije të plotë.', 'Pule, proshutë, djathë, sallatë, domate', 4.50, 'SANDWICH', 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=80'),
      ('Mix Sandwich', 'Kombinim mish dhe perimesh të freskëta.', 'Mish mix, perime, salcë, bukë', 4.00, 'SANDWICH', 'https://images.unsplash.com/photo-1509722747048-3f8b9a752cde?auto=format&fit=crop&w=700&q=80'),
      ('Pasta Carbonara', 'Pasta kremoze me guanciale dhe djathë.', 'Pasta, vezë, krem, pecorino, piper', 5.00, 'PASTA', 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=700&q=80'),
      ('Pasta Arrabbiata', 'Pasta me salcë domate dhe speca të thata.', 'Pasta, domate, hudhër, speca chili', 4.00, 'PASTA', 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=700&q=80'),
      ('Pasta Chicken', 'Pasta me salcë kremoze dhe pule.', 'Pasta, pule, krem, kërpudha, parmezan', 5.50, 'PASTA', 'https://images.unsplash.com/photo-1645112411341-6c4fd023715a?auto=format&fit=crop&w=700&q=80'),
      ('Pomfrit', 'Pomfrit të skuqur me kripë.', 'Patate, kripë, vaj', 2.00, 'SIDES', 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=700&q=80'),
      ('Pomfrit me Djathë', 'Pomfrit me djathë të shkrirë sipër.', 'Patate, djathë, erëza', 2.50, 'SIDES', 'https://images.unsplash.com/photo-1630384060421-cb20d1e1c148?auto=format&fit=crop&w=700&q=80'),
      ('Onion Rings', 'Rrathë qepëje të krisura.', 'Qepë, miell, erëza', 2.50, 'SIDES', 'https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=700&q=80'),
      ('Chicken Nuggets', 'Copëza pule të skuqura, 6 copë.', 'Pule, miell, speca', 3.50, 'SIDES', 'https://images.unsplash.com/photo-1562967960-61d6975862d0?auto=format&fit=crop&w=700&q=80'),
      ('Coca-Cola 0.33L', 'Pije gazuar e freskët.', 'Ujë, sheqer, aromë kola', 1.50, 'DRINKS', 'https://images.unsplash.com/photo-1622483767028-3f66f2b0c3f2?auto=format&fit=crop&w=700&q=80'),
      ('Fanta 0.33L', 'Pije me shije portokalli.', 'Ujë, sheqer, aromë agrumesh', 1.50, 'DRINKS', 'https://images.unsplash.com/photo-1624517453848-0e5d50ddbd10?auto=format&fit=crop&w=700&q=80'),
      ('Sprite 0.33L', 'Pije limoni e lehtë.', 'Ujë, sheqer, limon', 1.50, 'DRINKS', 'https://images.unsplash.com/photo-1625772299848-391b6a87ba7a?auto=format&fit=crop&w=700&q=80'),
      ('Ujë 0.5L', 'Ujë mineral pa gaz.', 'Ujë', 1.00, 'DRINKS', 'https://images.unsplash.com/photo-1548839140-29a749e1ae4d?auto=format&fit=crop&w=700&q=80')
  ) as v(name, description, ingredients, price, category, image_url)
  where not exists (
    select 1 from public.products p where lower(trim(p.name)) = lower(trim(v.name))
  );

  -- create_order llogarit vetëm me cent.
  update public.products set price_cents = round(price * 100)::integer
  where price_cents is null and price is not null;

  raise notice 'Seed URBAN BITE përfundoi për pronarin %.', v_admin_email;
end $$;