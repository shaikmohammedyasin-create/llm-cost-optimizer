-- Squeeze reports table (Supabase/Postgres)
create table if not exists public.reports (
  id uuid primary key,
  created_at timestamptz not null default now(),
  email text,
  company_name text,
  role text,
  monthly_spend_band text,
  workload jsonb not null,
  result jsonb not null,
  notes jsonb not null default '[]'::jsonb
);

-- Public reads go through server API which strips PII. Lock down direct access.
alter table public.reports enable row level security;
