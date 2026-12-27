-- Tus alimentos favoritos, con la cantidad que sueles tomar: [{"name": "Huevo", "grams": 110}, …]
alter table public.profiles
  add column favorites jsonb not null default '[]'
    check (jsonb_typeof(favorites) = 'array' and jsonb_array_length(favorites) <= 50 and pg_column_size(favorites) < 16384);

grant update (favorites) on public.profiles to authenticated;
