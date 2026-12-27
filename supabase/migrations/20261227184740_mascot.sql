-- La mascota que has elegido: {"animal": "otter", "color": "cinnamon", "build": "strong", "extra": "band"}
-- Si no se ha elegido ninguna (null), sale la de siempre (src/lib/mascot.ts).
alter table public.profiles
  add column mascot jsonb
    check (jsonb_typeof(mascot) = 'object' and pg_column_size(mascot) < 1024);

grant update (mascot) on public.profiles to authenticated;
