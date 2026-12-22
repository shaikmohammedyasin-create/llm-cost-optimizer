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
- **Evidence:** TBD

## 2026-12-22 (Tue) — Day 3 (audit & polish)
- **Hours worked:** ~0.5
- **What was done:** Ran full read-only audit of git hygiene, build/tests/security, all 6 MVP features, and all 15 root docs; changed Meterline CTA threshold in `src/components/calculator.tsx` from `baselineCents > 100000` to `savingsCents > 100000` (per Credex spec); fixed vitest `Resend` class mock in `src/lib/__tests__/email.test.ts` to eliminate stderr warning.
- **Blockers:** No GitHub remote/push yet; no live Vercel/Supabase/Resend/OpenAI keys; 0/3 real customer interviews completed; demo video not recorded yet.
- **Decisions:** Gate Meterline CTA strictly on estimated monthly savings > $1,000 rather than baseline spend > $1,000.
- **Evidence:** `npm run test` (32 passed, 0 stderr warnings), `npm run typecheck`, `npm run lint`; commit on 2026-12-22.

## 2026-12-23 (Tue) — Day 4 (planned)
- **Hours worked:** TBD
- **What was done:** Planned: deploy, Lighthouse pass, responsive QA, pricing snapshots, remaining interviews/metrics/docs polish.
- **Blockers:** TBD
- **Decisions:** TBD
- **Evidence:** TBD

## 2026-12-24 (Wed) — Day 5 (planned)
- **Hours worked:** TBD
- **What was done:** Planned: final verification, README/demo evidence, form submission before 6:00 PM IST.
- **Blockers:** TBD
- **Decisions:** TBD
- **Evidence:** TBD

## 2026-12-20 (cont.)
- Fixed pricing registry/docs to verified 2026-12-20 values (Mistral, Groq, DeepSeek active models only); removed invented DeepSeek mini tier.
- Added intake API with Zod validation, 1500-char cap, 10s timeout, per-IP rate limit, /day spend ledger, and safe manual fallback.
- Added reports API + public share page (/r/[id]) + OG image; Supabase adapter with local .data fallback; Resend env-gated.
- Built calculator UI (intake + editable inferred fields + multi-line form + charts + CTAs + email capture after results).
- Added tests for intake fallback/validation/cap and PII stripping; total 28 passing.

