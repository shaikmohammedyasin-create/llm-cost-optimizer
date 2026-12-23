# Ship-readiness hardening — design

Date: 2026-12-22 · Status: awaiting approval · Deadline: 2026-12-23 (form before 18:00 IST)

## Goal

Make the app safe and convincing for tomorrow's submission: production-ready DB
schema, hardened API routes, security headers, and CI that actually builds — with
**zero behavior changes to the cost engine or calculator UX**. Everything keeps
working with no keys set (local fallbacks intact); real keys enable real paths.

## Non-goals

- No cost-engine changes (locked design, 18 tests green).
- No calculator.tsx refactor (382 lines, works; splitting it pre-deadline is risk).
- No new features. Deploy itself is user-executed; we only make it one-click.

## 1. Database (`supabase/schema.sql`, `src/lib/report-store.ts`)

- Schema: add `CHECK` constraints (spend band enum values, text length caps),
  index on `created_at DESC`, column comments. RLS stays enabled with no public
  policies (deny-by-default; server uses service role).
- Store adapter:
  - Validate report `id` as UUID before touching REST/filesystem (rejects junk,
    avoids 400 noise and path surprises in the fallback).
  - Supabase REST calls get a 5s `AbortController` timeout and status-logged
    failures instead of silent `null`.
  - Local `.data/reports.json` writes become atomic (write temp file, rename)
    so a crash mid-write can't corrupt the store.

## 2. API routes (`src/app/api/**`)

- `POST /api/reports`: per-IP in-memory rate limit (10/min, same pattern as
  intake's `rateLimit`) — prevents row-spam and email-bombing on the public form.
- `next.config.ts`: add `headers()` with `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  a restrictive `Permissions-Policy`. Cheap Lighthouse best-practices points.
- Add `robots.ts` and `sitemap.ts` (site metadata already exists in layout).

## 3. Email (`src/lib/email.ts`)

- HTML-escape every interpolated value (numbers formatted safely, URL encoded)
  so a poisoned env/URL can't inject markup into the template.

## 4. CI + tests

- `.github/workflows/ci.yml`: add the missing `npm run build` step (CI currently
  lints/tests but never builds).
- New unit tests for the new pure helpers: UUID validation, rate limiter window
  behavior, email escaping. Keep total suite fast.

## 5. Docs

- `BUILD_LOG.md` / `DEVLOG.md`: honest entries for today's work.
- `DEPLOY.md`: note the new headers and CI build step if wording changes.

## Verification (all must pass before "done")

1. `npm run lint` — zero errors
2. `npm run typecheck` — zero errors
3. `npm test` — all green (existing 18 + new)
4. `npm run build -- --webpack` — clean build
5. Manual smoke: create report with no keys → local fallback works; `/r/[id]`
   renders; intake returns fallback JSON.

## Risks

- `cacheComponents: true` + custom `headers()`: verified pattern, but if the
  build complains we drop to per-route `middleware` or remove — lowest-priority item.
- In-memory rate limits reset per serverless instance; documented as best-effort,
  same caveat intake already carries.