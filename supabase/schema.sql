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

-- Constrain the spend band to the values the app sends (see BodySchema in
-- src/app/api/reports/route.ts) and cap free-text fields.
alter table public.reports drop constraint if exists reports_monthly_spend_band_check;
alter table public.reports add constraint reports_monthly_spend_band_check
  check (monthly_spend_band is null or monthly_spend_band in ('under_100', '100_1000', '1000_10000', '10000_plus'));
alter table public.reports drop constraint if exists reports_email_len_check;
alter table public.reports add constraint reports_email_len_check
  check (email is null or char_length(email) <= 320);
alter table public.reports drop constraint if exists reports_company_name_len_check;
alter table public.reports add constraint reports_company_name_len_check
  check (company_name is null or char_length(company_name) <= 120);
alter table public.reports drop constraint if exists reports_role_len_check;
alter table public.reports add constraint reports_role_len_check
  check (role is null or char_length(role) <= 120);

-- Newest-first listing is the only read pattern beyond lookup by id.
create index if not exists reports_created_at_idx on public.reports (created_at desc);

-- Public reads go through server API which strips PII. Lock down direct access.
alter table public.reports enable row level security;
