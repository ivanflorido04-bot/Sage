-- Los platos de cada persona son alimentos con una receta dentro: icono, raciones e ingredientes.
-- Los valores del alimento ya salen calculados de ella, así que el resto de la app no cambia.
alter table public.foods
  drop constraint foods_kind_check,
  add constraint foods_kind_check check (kind in ('food', 'supplement', 'dish')),
  add column recipe jsonb,
  add constraint foods_recipe_check check (
    (kind = 'dish') = (recipe is not null)
    and (recipe is null or (jsonb_typeof(recipe) = 'object' and length(recipe::text) < 20000))
  );

grant insert (recipe), update (recipe) on public.foods to authenticated;
