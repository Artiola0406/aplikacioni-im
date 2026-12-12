Në Supabase Dashboard, hap SQL Editor dhe ekzekuto të gjithë skedarin `porosia_menu.sql`.
Seed-i zëvendëson të gjitha porositë (artikujt e tyre fshihen me cascade) dhe produktet.
Për t’i dhënë një përdoruesi rolin `restaurant_admin`, ekzekuto UPDATE-n e mëposhtëm pasi të zëvendësosh email-in:
UPDATE public.profiles AS p SET role = 'restaurant_admin' FROM auth.users AS u WHERE u.id = p.id AND u.email = 'email@shembull.com';
