-- Macros y cantidad de cada comida. Pueden faltar: también se apuntan comidas solo con sus calorías.
alter table public.meals
  add column grams numeric(7, 1) check (grams > 0 and grams <= 10000),
  add column unit text not null default 'g' check (unit in ('g', 'ml')),
  add column protein numeric(6, 1) check (protein between 0 and 5000),
  add column carbs numeric(6, 1) check (carbs between 0 and 5000),
  add column fat numeric(6, 1) check (fat between 0 and 5000);

-- Los alimentos y suplementos que crea cada persona. Los valores son siempre por 100 g o 100 ml.
-- (Los alimentos comunes no están aquí: van dentro de la app, en src/lib/foodBase.ts.)
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  kind text not null default 'food' check (kind in ('food', 'supplement')),
  unit text not null default 'g' check (unit in ('g', 'ml')),
  serving_grams numeric(6, 1) not null default 100 check (serving_grams > 0 and serving_grams <= 5000),
  calories numeric(7, 3) not null check (calories between 0 and 1000),
  protein numeric(6, 3) not null default 0 check (protein between 0 and 100),
  carbs numeric(6, 3) not null default 0 check (carbs between 0 and 100),
  fat numeric(6, 3) not null default 0 check (fat between 0 and 100),
  created_at timestamptz not null default now()
);

create index foods_user_id_idx on public.foods (user_id);

-- Mismos permisos que las comidas: solo con sesión, y cada persona solo llega a lo suyo (RLS).
grant insert (grams, unit, protein, carbs, fat), update (grams, unit, protein, carbs, fat)
  on public.meals to authenticated;

revoke all on public.foods from anon, authenticated;
grant select, delete,
  insert (name, kind, unit, serving_grams, calories, protein, carbs, fat),
  update (name, kind, unit, serving_grams, calories, protein, carbs, fat)
  on public.foods to authenticated;

alter table public.foods enable row level security;

create policy "Ver mis alimentos" on public.foods
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Crear mis alimentos" on public.foods
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Cambiar mis alimentos" on public.foods
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Borrar mis alimentos" on public.foods
  for delete to authenticated using ((select auth.uid()) = user_id);
