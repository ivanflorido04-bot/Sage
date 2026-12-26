-- Perfil: una fila por persona, con los datos que no guarda el login.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  daily_calorie_goal integer check (daily_calorie_goal between 1 and 20000),
  created_at timestamptz not null default now()
);

-- Comidas: una fila por cada alimento o plato apuntado.
create table public.meals (
  id uuid primary key default gen_random_uuid(),
  -- Si no se indica, la comida es de quien ha iniciado sesión.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on date not null,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  name text not null check (char_length(trim(name)) between 1 and 120),
  calories integer not null check (calories between 0 and 20000),
  created_at timestamptz not null default now()
);

-- El diario siempre pregunta "mis comidas de este día": el índice lo hace rápido.
create index meals_user_id_eaten_on_idx on public.meals (user_id, eaten_on);

-- Seguridad: sin sesión no se puede hacer nada.
revoke all on public.profiles, public.meals from anon, authenticated;
grant select, update (name, daily_calorie_goal) on public.profiles to authenticated;
grant select, delete,
  insert (eaten_on, meal_type, name, calories),
  update (eaten_on, meal_type, name, calories)
  on public.meals to authenticated;

-- Y con sesión, cada persona solo llega a sus propias filas (RLS).
alter table public.profiles enable row level security;
alter table public.meals enable row level security;

create policy "Ver mi perfil" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Cambiar mi perfil" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "Ver mis comidas" on public.meals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Apuntar mis comidas" on public.meals
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Cambiar mis comidas" on public.meals
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Borrar mis comidas" on public.meals
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Al registrarse alguien, se crea su perfil automáticamente.
-- La función vive en un esquema privado para que no se pueda llamar desde la app.
create schema if not exists private;

create function private.create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, left(coalesce(trim(new.raw_user_meta_data ->> 'name'), ''), 80));
  return new;
end;
$$;

revoke all on function private.create_profile() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.create_profile();
