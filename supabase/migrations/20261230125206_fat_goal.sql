-- La grasa diaria, solo si repartes tú los macros. Sin ella, la reparte la app (src/lib/nutrition.ts).
-- Los hidratos no se guardan: son lo que falta hasta llegar a las calorías.
alter table public.profiles
  add column daily_fat_goal smallint check (daily_fat_goal between 1 and 1000);

grant update (daily_fat_goal) on public.profiles to authenticated;
