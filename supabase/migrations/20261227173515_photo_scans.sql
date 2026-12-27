-- Una fila por cada foto analizada, para poner un tope diario (supabase/functions/recognize-meal).
-- La foto no se guarda en ningún sitio.
create table public.photo_scans (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index photo_scans_user_id_created_at_idx on public.photo_scans (user_id, created_at);

-- Se pueden ver y apuntar, pero no borrar ni cambiar la fecha: si no, el tope no serviría.
revoke all on public.photo_scans from anon, authenticated;
grant select on public.photo_scans to authenticated;
grant insert (user_id) on public.photo_scans to authenticated;

alter table public.photo_scans enable row level security;

create policy "Ver mis fotos analizadas" on public.photo_scans
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Apuntar mis fotos analizadas" on public.photo_scans
  for insert to authenticated with check ((select auth.uid()) = user_id);
