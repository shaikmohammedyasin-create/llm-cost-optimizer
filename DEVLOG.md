# Dev Log

## 2026-12-20 (Day 1)

- Scaffolded Next.js 16 TS/Tailwind app; installed Zod/Vitest.
- Researched pricing via official docs/webfetch; recorded verified numbers and UNVERIFIED gaps in `.plan/pricing-research.md`.
- Implemented deterministic cost engine (`src/lib/cost-engine.ts`) with integer-cents math and fixed lever order.
- Added Zod schemas for workload input and LLM intake output (`src/lib/schemas.ts`) including per-field inferred/stated provenance.
- Added tests (18 total) covering reconciliation invariant, cascade deltas, clamps, no-op/edge cases, and schema rejection.
- Added CI (`.github/workflows/ci.yml`), `.env.example`, docs (`PRICING_SOURCES.md`, `MODEL_TIERS.md`, `TESTS.md`, `BUILD_LOG.md`).

### Notes / issues

- Mistral/Groq pricing not machine-verifiable via webfetch; left UNVERIFIED.
- Vitest config uses `.mts` to avoid ESM/CJS warning.
- Next.js added/maintains `AGENTS.md` nextjs-agent-rules block; treated as tool-generated file.

## 2026-12-20 (cont.)

- Implemented 70% sprint: intake API, report/share APIs, calculator UI, charts, CTAs, env-gated DB/email.

## 2026-12-21 (Day 2)

- Expanded UNIT_ECONOMICS from 246 to 454 words with break-even logic, cost-per-1k-reports rollup, value-per-lead math, and what-we-will-not-spend MVP boundaries; all sections math-verified against existing numbers.
- Rewrote RETRO from 5 short sections (209w total) to 5 x 150-400 word questions with the mojibake/BOM incident lesson, the cacheComponents lesson, and the master-to-main branch-rename lesson woven into each answer.
- Verified all 10 required markdown word counts and constraint checks: GTM 361w (300-700 ok), UNIT_ECONOMICS 454w (>=300 ok), LANDING_COPY hero 5 words (<=10 ok), subhead ok, 5 FAQs ok, METRICS 276w (in 200-500 ok), TESTS 278w (>30 ok).
- Marked T1 [x] in `.plan/day2-ledger.md` with word-count evidence; updated `.gitignore` to include `.plan/`.
- Restarted `npm run dev` for screenshot capture; verified CI on `main` runs lint + typecheck + tests.

## 2026-12-22 (Day 3)

- Ran full read-only audit across git hygiene, build/tests/security, MVP features F1–F6, and all 15 root markdown files.
- Changed Meterline CTA condition in `src/components/calculator.tsx` from `baselineCents > 100000` to `savingsCents > 100000` (per Credex PDF spec).
- Replaced arrow-function `Resend` mock with a class mock in `src/lib/__tests__/email.test.ts` to clear the vitest stderr constructor warning.
- Re-verified `npm run test`, `npm run typecheck`, and `npm run lint` cleanly on `main`.

## 2026-12-23 (Day 4) - ship-readiness hardening

- Applied the approved design in `docs/plans/2026-12-22-ship-readiness-design.md`: production-ready `supabase/schema.sql` (spend-band/length CHECK constraints, created_at index), hardened report store (UUID validation, fetch timeout, atomic writes, logged fallbacks), rate-limited reports API, security headers, robots/sitemap, escaped email HTML, and a build step in CI.
- Added `rate-limit.test.ts` and extended the report-store and email tests; suite is now 38 passing across 6 files.
- Verified lint, typecheck, tests, and the webpack build; smoke-tested the production server without keys (local fallback, share page, 404 on bad ids, headers).

## 2026-12-23 (Day 4, cont.) - UI port, live integrations, Groq intake

- Ported the uploaded frontend into `src/ui` (real model registry + real cost engine) and deleted the old `src/components/calculator.tsx`; deployed to Vercel.
- Verified Supabase persistence and Resend email against the live deployment; wired the "Email me the report" form to `/api/reports` instead of the demo-only capture.
- Switched intake from OpenAI to Groq's OpenAI-compatible endpoint (`openai/gpt-oss-20b` after `llama-3.3-70b-versatile` was retired); added one retry on unusable output and markdown-fence stripping.
- Ran a 100-check production sweep across backend API, security, code/data integrity, a11y/SEO/performance, and browser E2E; fixed every failure found: 6-line workload cap, serialized local-store writes, root `og:image`, unique dialog ids.
- Added HSTS and refreshed README / BUILD_LOG / DEVLOG; the suite is now 42 passing across 6 files.
- Deferred until after submission: CSP nonce middleware, shared rate-limit store, and the Node module-type warning.
