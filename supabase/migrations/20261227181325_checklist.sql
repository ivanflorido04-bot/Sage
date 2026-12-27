-- Qué sale en la checklist de cada día: momentos ('breakfast', 'lunch'…) y nombres de suplementos.
-- Lo que está hecho no se guarda aquí: se sabe por las comidas apuntadas (src/lib/checklist.ts).
-- Si no se ha elegido nada (null), salen desayuno, comida y cena.
alter table public.profiles
  add column checklist text[]
    check (cardinality(checklist) <= 30 and length(array_to_string(checklist, ',', '')) <= 4000);

grant update (checklist) on public.profiles to authenticated;
