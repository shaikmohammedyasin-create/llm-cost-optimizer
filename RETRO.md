# Retro

> Status: expanded 2026-12-21 (Day 2) to 150-400 words per question, as required.

## 1) What shipped and why

Sprint day 1 (Dec 20) shipped the foundation plus the 70% slice. The foundation: a deterministic integer-cents cost engine with a strict lever cascade (downgrade -> routing -> caching -> batch -> Meterline discount) where `baseline - sum(levers) === optimised` holds by construction; a six-provider pricing registry with official source URLs and checked dates, with unverified providers explicitly marked UNVERIFIED instead of guessed; Zod schemas for workload input and LLM intake output with per-field inferred/stated provenance; 30 tests; and CI on `main`. The 70% slice: `POST /api/intake` with Zod validation, 1500-char cap, 10s timeout, per-IP rate limit, a $5/day LLM spend ledger, and a user-safe manual fallback; report persistence through Supabase Postgres REST when env keys exist, else a local `.data/reports.json` fallback; the public share route `/r/[id]` with PII stripped (email, company, role, spend band) plus an OG image; env-gated Resend email; and the calculator UI: a multi-line workload form with per-line task/quality/volume fields, clean localStorage migration, a results screen with headline and annual savings, per-line breakdown, dynamic Top-3 model recommendations, a Recharts lever chart, a >$1,000/mo CTA, an honest-take banner when savings are under $50/mo, and post-results lead capture.

The ordering was deliberate: make the math trustworthy before the UI. The engine contract (lever order, clamps, invariants) is frozen and tested, so everything above it can be replaced without touching money math. Unknowns are surfaced to the user (UNVERIFIED markers, labeled assumptions) rather than hidden behind invented precision. PII stripping lives at the API boundary (`toPublicReport`), not in the client, so the public route cannot leak stored fields even if the UI regresses. Day 2 (Dec 21) is the submission-readiness pass: docs expansion, UX/ARIA audit, screenshots, deploy handoff doc, and a secrets audit.

## 2) What broke / was hard

`websearch` returned 402 all day, so pricing research ran through `webfetch` only, and two provider pages (Mistral, Groq) were machine-unreadable; the right call was marking them UNVERIFIED instead of inventing numbers. The first engine draft double-counted levers (caching applied to pre-routing input; the discount overlapped batch savings); it was replaced by a strict cascade order, the `easyShare + batch <= 100` clamp, and reconciliation tests that make the invariant structural.

On tooling: PowerShell's `Set-Content -Encoding utf8` silently writes a UTF-8 BOM, which corrupted a doc and `supabase/schema.sql` until caught by a byte-level audit; content writes moved to BOM-free paths. Next.js 16 was the biggest conceptual shock: with `cacheComponents` on by default, the old `force-dynamic` escape hatch stopped being the right tool for `/r/[id]`; the fix was to `await connection()` inside a `<Suspense>` boundary instead. The repo had also been initialized with `master` as default branch while CI targeted `main`; a preflight check caught it and `git branch -m master main` fixed it before any remote existed.

Recharts initially clipped at 375px, forcing explicit min sizing plus an accessible fallback. The persisted localStorage shape changed between iterations, forcing a versioned migration rather than a drop. And the intake fallback copy first leaked implementation detail (env var names); it was rewritten to neutral user-safe language, and that constraint entered the review checklist.

## 3) What I would do next with more time

Property-based/fuzz tests over random workloads so the cascade order is proven under arbitrary input, not just the hand-picked cases. A pricing sync script with source snapshots and drift alerts so the "checked" dates stop going stale without a human noticing. A live deploy with real Supabase/Resend/OpenAI keys: intake happy + fallback paths verified in production, `/r/[id]` checked in incognito, OG image confirmed, and a mobile Lighthouse run pushed to Perf >= 85 / A11y >= 90 / BP >= 90 with fixes until it passes. Three real customer interviews to fill `USER_INTERVIEWS.md` with actual notes and quotes - that file stays a clean template until it is real, and fabrication is the one thing this submission cannot contain. A short demo video for the README link slot. Verification of Groq cache/batch discounts against official docs so those no-op levers either gain a verified number or stay visibly unverified. And a small regression that applies `supabase/schema.sql` to a scratch Postgres, proving the Supabase path instead of assuming it.

## 4) What I learned

Four lessons stuck hardest. First, math must be a contract: an explicit non-overlapping lever order plus cascade deltas is what makes `baseline - sum(levers) === optimised` hold by construction, and the product's credibility stands on that one invariant. Second, "verified" has to mean a real source URL plus a checked date; unknowns belong on screen, not in the padding.

The mojibake lesson was the most expensive small thing in the build. PowerShell `Set-Content -Encoding utf8` emits a BOM; a few edits later, files began showing corrupted sequences and the BOM was riding into `supabase/schema.sql`, where Postgres would have misread the file. The fix is mechanical and now part of the loop: never write content files through BOM-emitting defaults, prefer byte-level (Python) writes, and grep-audit for BOM and mojibake markers after every batch of doc edits - that audit is exactly what caught the schema BOM before it could break a live deploy.

The `cacheComponents` lesson: on Next.js 16 the App Router is cached by default, and the `force-dynamic` reflex from older versions was simply the wrong tool. The correct pattern is to `await` the genuinely dynamic source (`connection()`) and wrap that await in `<Suspense>`; everything else in the page stays static and cached. Getting this backwards produced a page that was both wrong and slow.

The `master` -> `main` lesson: pin the branch name before writing the CI workflow - `git branch --show-current` must match `on.push.branches` in `ci.yml`. Renaming is a one-command fix while the repo is local-only and becomes real work once a remote, forks, or CI runs exist.

And a trust detail: the honest-take banner (savings under $50/mo) is a feature, not friction - a tool that tells the user the savings are small earns more trust than one that hides it.

## 5) Evidence

All of the following is reproducible locally with no keys:

- `npm run test`: 30/30 passing across 4 files (engine invariants, cascade deltas, clamps; intake fallback/validation/cap; PII stripping; schema rejection).
- `npm run typecheck` and `npm run lint`: clean.
- `next build -- --webpack`: success on Next.js 16.5.3.
- Encoding audit: 0 BOMs and 0 mojibake markers in `src/` and the root docs.
- Dev smoke: `/` and `/r/test-id` render clean; intake happy + fallback paths verified with keys absent.

Commit history on `main` (local, nothing pushed): `6d8c524 -> 7a8cb0a -> e043bb0 -> 183775e`, all dated 2026-12-20 (Day 1), with the Day-2 conventional commit landing on 2026-12-21 on a clean tree - two distinct commit days so far, targeting at least five by Dec 24, no backdating. CI: `.github/workflows/ci.yml` targets `main` and runs lint + typecheck + tests.

Key files: `src/lib/cost-engine.ts`, `src/data/models.ts`, `src/lib/report-store.ts` (`toPublicReport` PII strip), `supabase/schema.sql` (includes `role` + `monthly_spend_band` columns), `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `TESTS.md`. `BUILD_LOG.md` and `DEVLOG.md` carry the day-by-day entries that match this commit history.
