-- El peso de cada persona: como mucho uno por día. Si te pesas otra vez el mismo día, cambia el de ese día.
create table public.weights (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_on date not null,
  kg numeric(4, 1) not null check (kg between 30 and 300),
  created_at timestamptz not null default now(),
  primary key (user_id, measured_on)
);

revoke all on public.weights from anon, authenticated;
grant select, delete, insert (measured_on, kg), update (measured_on, kg) on public.weights to authenticated;

alter table public.weights enable row level security;

create policy "Ver mi peso" on public.weights
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Apuntar mi peso" on public.weights
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Cambiar mi peso" on public.weights
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Borrar mi peso" on public.weights
  for delete to authenticated using ((select auth.uid()) = user_id);

-- La meta es opcional.
alter table public.profiles add column weight_goal numeric(4, 1) check (weight_goal between 30 and 300);
grant update (weight_goal) on public.profiles to authenticated;
