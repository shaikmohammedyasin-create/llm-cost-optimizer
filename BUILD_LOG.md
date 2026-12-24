# Build Log

> Honest daily log. Times are approximate local working blocks. No backdated commits.

## 2026-12-18 (Thu) — pre-start
- **Hours worked:** 0
- **What was done:** Assignment not yet received/started.
- **Blockers:** N/A
- **Decisions:** N/A
- **Evidence:** N/A (no commit required)

## 2026-12-19 (Fri) — pre-start
- **Hours worked:** 0
- **What was done:** Assignment not yet received/started.
- **Blockers:** N/A
- **Decisions:** N/A
- **Evidence:** N/A (no commit required)

## 2026-12-20 (Sat) — Day 1 (foundation)
- **Hours worked:** ~3.5
- **What was done:** Ingested spec; created sprint plan; scaffolded Next.js 16 (TS strict, Tailwind, App Router) + Vitest/Zod; researched official pricing (OpenAI/Anthropic/Google/DeepSeek verified; Mistral/Groq marked UNVERIFIED); built deterministic integer-cents cost engine with cascade-delta lever order and reconciliation invariant; added 18 tests (14 engine + 4 schema) all passing; added CI workflow, env example, pricing/model-tier docs.
- **Blockers:** `websearch` unavailable (402) — used `webfetch` only; Mistral/Groq pricing not machine-verifiable from fetched pages (kept UNVERIFIED, no invented prices).
- **Decisions:** Integer-cents math; cascade deltas (no double-counting); meterline discount applied once at workload level as labeled assumption; batch clamp total-traffic basis (`easyShare + batch <= 100`); cache lever uses cache-read rate on non-routed post-downgrade input only; cache-write excluded (advisory).
- **Evidence:** `npm run test` (18 passed), `npm run typecheck`, `npm run lint`; commit(s) on 2026-12-20.

## 2026-12-21 (Sun) — Day 2 (doc expansion & UX prep)
- **Hours worked:** ~6
- **What was done:** Expanded UNIT_ECONOMICS from 246→454 words adding break-even, cost-per-1k-reports, value-per-lead, and what-we-will-not-spend sections with math-verified rollups; rewrote RETRO from 5 short sections to 5 × 150-400 word questions weaving mojibake/BOM, cacheComponents, and master→main lessons; appended Dec 21 entries to BUILD_LOG and DEVLOG; verified all 10 required MD word counts and constraint checks; marked T1 [x] in day2-ledger with GTM 361w evidence.
- **Blockers:** No live Supabase/Resend/OpenAI keys for production wiring; no GitHub remote for push.
- **Decisions:** GTM expanded with "First-30-day success metrics" section (361w) meets 300–700w requirement; UNIT_ECONOMICS at 454w meets ≥300w; RETRO per-question counts: Q1 290w, Q2 227w, Q3 177w, Q4 299w, Q5 170w — all in 150–400w range.
- **Evidence:** Expanded docs verified against the word-count/constraint checks above; commit on 2026-12-21.

## 2026-12-22 (Tue) — Day 3 (audit & polish)
- **Hours worked:** ~0.5
- **What was done:** Ran full read-only audit of git hygiene, build/tests/security, all 6 MVP features, and all 15 root docs; changed Meterline CTA threshold in `src/components/calculator.tsx` from `baselineCents > 100000` to `savingsCents > 100000` (per Credex spec); fixed vitest `Resend` class mock in `src/lib/__tests__/email.test.ts` to eliminate stderr warning.
- **Blockers:** No GitHub remote/push yet; no live Vercel/Supabase/Resend/OpenAI keys; 0/3 real customer interviews completed; demo video not recorded yet.
- **Decisions:** Gate Meterline CTA strictly on estimated monthly savings > $1,000 rather than baseline spend > $1,000.
- **Evidence:** `npm run test` (32 passed, 0 stderr warnings), `npm run typecheck`, `npm run lint`; commit on 2026-12-22.

## 2026-12-23 (cont.) - ship-readiness hardening
- **What was done:** DB schema constraints + created_at index; UUID guard, 5s REST timeout, atomic local writes, and logged (not swallowed) Supabase failures in the report store; 10/min per-IP limit on POST /api/reports; security headers (nosniff, frame DENY, referrer policy, permissions policy); robots.ts + sitemap.ts; HTML escaping in report email; CI now runs the webpack build.
- **Blockers:** Live Supabase/Resend/OpenAI keys still not in .env.local; deploy is user-executed.
- **Decisions:** Reused the intake rate-limiter via a shared `src/lib/rate-limit.ts` (intake re-exports it) instead of duplicating the map; kept RLS deny-by-default with server-only service-role access.
- **Evidence:** `npm run lint`, `npm run typecheck`, `npm test` (38 passed, 6 files), `npm run build -- --webpack` clean; production-server smoke: POST /api/reports -> 200 (storage=local, email not sent), GET by id -> 200, invalid id -> 404, /r/[id] -> 200, robots.txt + headers verified.

## 2026-12-23 (cont.) - new UI port + deploy
- **What was done:** Ported the uploaded frontend UI into the Next app under `src/ui` (driven by the real model registry and real cost engine; demo pricing replaced), deleted the old `src/components/calculator.tsx`, added the Squeeze favicon (`icon.svg` + 16/32/48 `favicon.ico`), fixed the 500 on `/r/[id]/opengraph-image` (Satori requires a single child or explicit flex per div), deployed to Vercel (https://llm-cost-optimizer-flame.vercel.app), and set `NEXT_PUBLIC_APP_URL` in Production.
- **Blockers:** Supabase/Resend/OpenAI keys not set yet; demo video, 3 real interviews, and the Dec 24 commit still open.
- **Decisions:** Kept the UI's own component/type shape and replaced only its data/math layer (`api-adapter.ts` + `real-engine.ts`) so the locked cost engine was untouched.
- **Evidence:** lint/typecheck clean, 38 tests passing, webpack build clean; live smoke: `/` 200, intake fallback 200, POST /api/reports 200 with email/company stripped, `/r/[id]` 200 with no PII in HTML, OG image 200 `image/png` after the fix; CI green on the prior push (run 51255679189).

## 2026-12-23 (cont.) - live integrations, Groq intake, production sweep
- **What was done:** Verified Supabase persistence and Resend email live (report survives across instances, share page renders, PII stripped, OG 200, `email.sent=true`); switched intake from OpenAI to Groq (OpenAI-compatible endpoint; `openai/gpt-oss-20b` after `llama-3.3-70b-versatile` was retired; retry-once on unusable output; fence stripping); wired the "Email me the report" button to `/api/reports`; added HSTS; capped workloads at 6 lines; serialized local fallback writes with UUID temp files; added a root OG image and unique dialog ids; ran a 100-check production sweep (backend, security, code/data, a11y/SEO, browser E2E) and fixed every failure.
- **Blockers:** Demo video, 3 real customer interviews, and the Dec 24 commit still open.
- **Decisions:** Groq over OpenAI for intake (free tier, OpenAI-compatible); keep the per-instance in-memory rate limiter and defer CSP/shared-store polish until after submission.
- **Evidence:** 42 tests passing (6 files), lint/typecheck/build clean, 100/100 checks after fixes, CI green; live smoke: intake `mode=llm`, 7-line payload 400, `og:image` 200 PNG, share page persists across reload.

## 2026-12-24 (Wed) - Day 5 (submission day)
- **Pending:** final verification, demo video link, 3 real customer interviews, final commit (5th calendar day), form submission before 6:00 PM IST.
## 2026-12-20 (cont.)
- Fixed pricing registry/docs to verified 2026-12-20 values (Mistral, Groq, DeepSeek active models only); removed invented DeepSeek mini tier.
- Added intake API with Zod validation, 1500-char cap, 10s timeout, per-IP rate limit, /day spend ledger, and safe manual fallback.
- Added reports API + public share page (/r/[id]) + OG image; Supabase adapter with local .data fallback; Resend env-gated.
- Built calculator UI (intake + editable inferred fields + multi-line form + charts + CTAs + email capture after results).
- Added tests for intake fallback/validation/cap and PII stripping; total 28 passing.

