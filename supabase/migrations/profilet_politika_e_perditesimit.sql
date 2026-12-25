-- Rregullon ruajtjen e profilit: profiles_update_own e lexonte profiles brenda politikës së vet
-- dhe çdo përditësim dështonte me «infinite recursion».
-- Roli mbetet i mbrojtur nga lejet e kolonave: authenticated nuk ka UPDATE mbi role.
-- Idempotent. Ekzekuto manualisht në Supabase SQL Editor PAS gjurmimi_lejet_e_korrierit.sql (30).

revoke update (role) on public.profiles from anon, authenticated;

drop policy if exists profiles_update_own_allowed_fields on public.profiles;
create policy profiles_update_own_allowed_fields
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists profiles_update_own on public.profiles;

-- ---------------------------------------------------------------------------
-- Verifikim — PRITET: politikat_update = 1, roli_i_mbrojtur = true
-- ---------------------------------------------------------------------------
select
  (select count(*) from pg_policies
    where schemaname = 'public' and tablename = 'profiles' and cmd = 'UPDATE') as politikat_update,
  not has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE') as roli_i_mbrojtur;
