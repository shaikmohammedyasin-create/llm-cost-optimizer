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
- Implemented 70% sprint: intake API, report/share APIs, calculator UI, charts, CTAs, env-gated DB/email adapters.
- Hardened pricing registry against verified official pages; removed unverified DeepSeek mini.
- Tests expanded to 28 (engine+schema+intake+PII).

