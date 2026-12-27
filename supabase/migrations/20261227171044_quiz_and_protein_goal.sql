-- Lo que sale del cuestionario inicial. Todo puede faltar: se puede usar la app sin hacerlo.
-- La grasa y los hidratos no se guardan: se calculan con las calorías y la proteína (src/lib/nutrition.ts).
alter table public.profiles
  add column daily_protein_goal smallint check (daily_protein_goal between 1 and 500),
  add column quiz_answers jsonb check (jsonb_typeof(quiz_answers) = 'object' and pg_column_size(quiz_answers) < 8192),
  -- Cuándo lo terminó o dijo «Ahora no», para no abrirlo solo otra vez.
  add column quiz_seen_at timestamptz;

grant update (daily_protein_goal, quiz_answers, quiz_seen_at) on public.profiles to authenticated;
