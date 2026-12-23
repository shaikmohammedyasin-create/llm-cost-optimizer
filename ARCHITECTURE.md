# Architecture

## Goal
Squeeze estimates LLM workload savings deterministically. Users can describe a workload in plain English, review inferred fields, then compute baseline vs optimized monthly cost using sourced pricing and explicit levers.

## High-level flow
1. **Landing + calculator (client)** (`src/app/page.tsx`, `src/components/calculator.tsx`)
   - Multi-line workload form (6 providers / 3 tiers).
   - Plain-English intake box with example chips.
   - Inferred values are labeled and editable before calculation.
   - Results/charts/callouts render from deterministic engine output.
   - localStorage persistence (`squeeze:v1`).

2. **Intake API** (`POST /api/intake`, `src/app/api/intake/route.ts`)
   - Server-side only. Validates input (<=1500 chars).
   - Per-IP rate limit + $5/day global spend ledger (`os.tmpdir()` JSON).
   - Calls OpenAI Responses-compatible chat completions only when `GROQ_API_KEY` is set.
   - Validates LLM JSON with Zod (`IntakeResponseSchema`) including per-field `stated|inferred` provenance.
   - On any failure/timeout/cap/missing key: returns safe local fallback.

3. **Deterministic cost engine** (`src/lib/cost-engine.ts`)
   - Integer cents only; no floating point on pricing path.
   - Lever order (non-overlapping, cascade deltas): downgrade â†’ routing(easyShare) â†’ caching(cache-read on non-routed input) â†’ batch(total-traffic basis, clamped `easyShare+batch<=100`) â†’ Meterline flat discount (workload-level assumption).
   - Invariant: `baseline - sum(levers) === optimised` per line and workload.

4. **Pricing registry** (`src/data/models.ts`)
   - 17 active verified/priced models across 6 providers.
   - Each entry carries `source` URL + `checked` date.
   - Unsupported cache/batch capabilities are `null` and treated as no-ops.

5. **Reports/storage** (`/api/reports`, `/api/reports/[id]`, `src/lib/report-store.ts`)
   - Default adapter: Supabase Postgres via REST (`SUPABASE_SERVICE_ROLE_KEY`) when env present.
   - Safe local fallback: `.data/reports.json` when DB env missing/unavailable.
   - Public report payload strips `email` and `companyName`.

6. **Share/report UI** (`/r/[id]`, `/r/[id]/opengraph-image`)
   - Public share page renders only non-PII report data.
   - Dynamic OG image generated server-side via `next/og`.

7. **Email** (`src/lib/email.ts`)
   - Resend used only when `RESEND_API_KEY` is set.
   - Email capture happens only after results.

## Safety / constraints
- No secrets in client bundle; `.env.example` only.
- No LLM in cost math.
- Intake capped (1500 chars, timeout 10s, rate limit, daily spend cap).
- Unverified pricing is not invented; unsupported levers no-op.

## Key files
- `src/lib/cost-engine.ts` â€” math/invariants
- `src/data/models.ts` â€” pricing registry
- `src/lib/schemas.ts` â€” Zod contracts
- `src/lib/intake-runner.ts` â€” intake LLM + fallback
- `src/lib/report-store.ts` â€” Supabase/local report storage
- `src/components/calculator.tsx` â€” UI
- `supabase/schema.sql` â€” DB schema