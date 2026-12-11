create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  profile jsonb not null,
  plan jsonb not null,
  created_at timestamptz default now()
);

create table set_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  plan_id uuid references plans on delete cascade,
  exercise_id text not null,
  exercise_name text,
  set_number int,
  reps int,
  weight_kg numeric,
  created_at timestamptz default now()
);

create index on set_logs (user_id, exercise_id, created_at desc);
create index on plans (user_id, created_at desc);

alter table plans enable row level security;
alter table set_logs enable row level security;

create policy own_plans on plans for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_logs on set_logs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
