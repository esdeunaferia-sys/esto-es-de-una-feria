-- Permisos del administrador (/admin).
-- Se pega UNA vez en Supabase → SQL Editor → New query → Run.
-- Se puede volver a correr sin romper nada (borra y recrea las políticas).
--
-- Idea: la anon key del sitio es pública y solo deja LEER ferias activas.
-- Para crear, editar y borrar hay que iniciar sesión con un usuario que esté
-- en la tabla `admins`. Nadie más puede escribir.

-- 1) Tabla con los usuarios que son administradores
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- Sin políticas en `admins`: nadie la puede leer ni tocar desde el sitio.
-- Se maneja solo desde el panel de Supabase.

-- 2) Función que responde "¿el usuario que está usando el sitio es admin?"
--    `security definer` = corre con permisos del dueño, así puede mirar `admins`
--    aunque la tabla esté cerrada.
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke execute on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;

-- 3) Tabla `ferias`: el admin ve todas (también las ocultas) y puede escribir.
--    La política pública de siempre ("Permitir lectura publica de ferias activas")
--    no se toca.
drop policy if exists "Admin ve todas las ferias" on public.ferias;
create policy "Admin ve todas las ferias" on public.ferias
  for select to authenticated using ((select public.es_admin()));

drop policy if exists "Admin crea ferias" on public.ferias;
create policy "Admin crea ferias" on public.ferias
  for insert to authenticated with check ((select public.es_admin()));

drop policy if exists "Admin modifica ferias" on public.ferias;
create policy "Admin modifica ferias" on public.ferias
  for update to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

drop policy if exists "Admin borra ferias" on public.ferias;
create policy "Admin borra ferias" on public.ferias
  for delete to authenticated using ((select public.es_admin()));

-- 4) Fotos (bucket `fotos-feria`): el admin puede subir, reemplazar y borrar.
--    Verlas sigue siendo público, como hasta ahora.
drop policy if exists "Admin lista fotos" on storage.objects;
create policy "Admin lista fotos" on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos-feria' and (select public.es_admin()));

drop policy if exists "Admin sube fotos" on storage.objects;
create policy "Admin sube fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos-feria' and (select public.es_admin()));

drop policy if exists "Admin reemplaza fotos" on storage.objects;
create policy "Admin reemplaza fotos" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos-feria' and (select public.es_admin()))
  with check (bucket_id = 'fotos-feria' and (select public.es_admin()));

drop policy if exists "Admin borra fotos" on storage.objects;
create policy "Admin borra fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos-feria' and (select public.es_admin()));

-- 5) Darte de alta como admin. ANTES creá el usuario en
--    Authentication → Users → Add user, y cambiá el email de abajo por el tuyo.
insert into public.admins (user_id, email)
select id, email from auth.users where email = 'CAMBIAR-POR-TU-EMAIL@ejemplo.com'
on conflict (user_id) do nothing;

-- Para chequear que quedó: tiene que aparecer tu email.
select * from public.admins;
