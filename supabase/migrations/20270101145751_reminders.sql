-- Avisos para apuntar las comidas: solo llegan si a esa hora no has apuntado nada.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- Los móviles y ordenadores donde has encendido los avisos.
-- El envío solo va a los servicios de avisos de los navegadores, nunca a otra dirección.
create table public.push_devices (
  endpoint text primary key check (
    length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
  ),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null check (length(p256dh) between 80 and 100),
  auth_key text not null check (length(auth_key) between 16 and 40),
  -- Una zona que no existe da error aquí, y así nunca llega a la tarea que envía los avisos.
  time_zone text not null check (length(time_zone) <= 64 and (timestamptz '2026-01-01 00:00+00' at time zone time_zone) is not null),
  seen_at timestamptz not null default now(), -- la última vez que abriste la app
  created_at timestamptz not null default now()
);
create index push_devices_user_id_idx on public.push_devices (user_id);

-- A qué hora te avisa de cada comida.
create table public.reminders (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner')),
  remind_at time not null check (remind_at between '05:00' and '23:30'),
  active boolean not null default true,
  sent_on date, -- el último día que se envió: como mucho uno al día
  primary key (user_id, meal_type)
);

revoke all on public.push_devices, public.reminders from anon, authenticated;
grant select, delete, insert (endpoint, p256dh, auth_key, time_zone, seen_at), update (endpoint, p256dh, auth_key, time_zone, seen_at) on public.push_devices to authenticated;
grant select, insert (meal_type, remind_at, active), update (meal_type, remind_at, active) on public.reminders to authenticated;
grant select, delete on public.push_devices to service_role;

alter table public.push_devices enable row level security;
alter table public.reminders enable row level security;

create policy "Ver mis dispositivos" on public.push_devices
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Añadir mis dispositivos" on public.push_devices
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Cambiar mis dispositivos" on public.push_devices
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Quitar mis dispositivos" on public.push_devices
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Ver mis avisos" on public.reminders
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Crear mis avisos" on public.reminders
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Cambiar mis avisos" on public.reminders
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Lo de dentro: la API no llega a este esquema.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- El par de claves con el que se firman los avisos. Las crea la propia función la primera vez.
create table private.push_keys (
  id boolean primary key default true check (id),
  public_key text not null,
  private_key text not null
);

-- Los avisos que tocan ahora, con la hora de cada dispositivo.
-- Si llevas 3 días sin abrir la app, dejan de llegar hasta que vuelvas.
create view private.due_reminders as
select d.endpoint, d.p256dh, d.auth_key, d.user_id, r.meal_type, here.clock::date as day,
  p.mascot ->> 'animal' as animal, p.mascot ->> 'color' as color
from public.push_devices d
join public.reminders r on r.user_id = d.user_id
join public.profiles p on p.id = d.user_id
cross join lateral (select now() at time zone d.time_zone as clock) here
where r.active
  and d.seen_at > now() - interval '3 days'
  and here.clock >= here.clock::date + r.remind_at
  and here.clock < here.clock::date + r.remind_at + interval '20 minutes'
  and r.sent_on is distinct from here.clock::date
  and not exists (
    select 1 from public.meals m
    where m.user_id = d.user_id and m.eaten_on = here.clock::date and m.meal_type = r.meal_type
  );

-- Recoge los que tocan y los marca como enviados a la vez, para que ninguno salga dos veces.
create function public.take_reminders()
returns table (endpoint text, p256dh text, auth_key text, meal_type text, animal text, color text)
language sql security definer set search_path = '' as $$
  with due as materialized (select * from private.due_reminders),
  marked as (
    update public.reminders r set sent_on = due.day from due
    where r.user_id = due.user_id and r.meal_type = due.meal_type and r.sent_on is distinct from due.day
    returning r.user_id, r.meal_type
  )
  select due.endpoint, due.p256dh, due.auth_key, due.meal_type, due.animal, due.color
  from due join marked on marked.user_id = due.user_id and marked.meal_type = due.meal_type
$$;

-- Devuelve las claves. Si se le pasan unas y aún no había, guarda esas.
create function public.push_keys(new_public text default null, new_private text default null)
returns table (public_key text, private_key text)
language plpgsql security definer set search_path = '' as $$
begin
  if new_public is not null and new_private is not null then
    insert into private.push_keys (public_key, private_key) values (new_public, new_private) on conflict do nothing;
  end if;
  return query select k.public_key, k.private_key from private.push_keys k;
end
$$;

-- Solo las puede usar la función send-reminders.
revoke execute on function public.take_reminders(), public.push_keys(text, text) from public, anon, authenticated;
grant execute on function public.take_reminders(), public.push_keys(text, text) to service_role;

-- Cada 5 minutos miramos si toca algún aviso. Solo entonces se llama a la función.
select cron.schedule('meal-reminders', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://zguyloyvfmkmsmnuuvhv.supabase.co/functions/v1/send-reminders',
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  )
  where exists (select 1 from private.due_reminders)
$$);
-- El historial de la tarea no crece sin fin.
select cron.schedule('clean-cron-history', '17 4 * * *', $$
  delete from cron.job_run_details where end_time < now() - interval '7 days'
$$);
