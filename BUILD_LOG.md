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

## 2026-12-21 (Sun) — Day 2 (planned)
- **Hours worked:** TBD
- **What was done:** Planned: `/api/intake` (server-only LLM, Zod, fallback, rate limit, $5/day cap), `/api/reports` persistence, `PROMPTS.md`, core workload form UI.
- **Blockers:** TBD
- **Decisions:** TBD
- **Evidence:** TBD

## 2026-12-22 (Mon) — Day 3 (planned)
- **Hours worked:** TBD
- **What was done:** Planned: results UI (lever chart, callouts), shareable report route + OG image, email capture, interview #1 notes.
- **Blockers:** TBD
- **Decisions:** TBD
- **Evidence:** TBD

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
