# Tests

## Run

```bash
npm run test
npm run typecheck
npm run lint
npm run build -- --webpack
```

## Current automated tests (Vitest)

Total: **28 tests** (4 files) â€” verified 2026-12-20.

### `src/lib/__tests__/cost-engine.test.ts` (14)
- formats cents
- reconciles line/workload invariant (`baseline - sum(levers) === optimised`)
- cascade deltas / no double counting (routing+downgrade)
- meterline applied once at workload level (line meterline = 0)
- caching applies to non-routed input only
- batch+easy clamp (total-traffic basis) and batch on non-routed slice
- downgrade no-op at smallest tier
- cache/batch no-op when provider lacks support
- 100% cache hit
- 0% batch share
- small workload (<$50/mo) integer math
- large workload (>$1000/mo) multi-line totals
- unknown model lenient no-op
- unknown model strict throws

### `src/lib/__tests__/schemas.test.ts` (4)
- accepts valid intake JSON with per-field inferred/stated provenance
- rejects malformed/out-of-range/hallucinated values
- rejects missing required fields (fallback trigger case)
- enforces integer token counts and 0-100 percentages

### `src/lib/__tests__/intake.test.ts` (9)
- fallback when `GROQ_API_KEY` missing
- valid LLM JSON passes schema and is accepted
- invalid JSON -> fallback
- schema-invalid LLM output -> fallback
- timeout/abort -> fallback
- daily spend cap reached -> fallback
- fallback intake marks inferred/stated and parses token hint
- per-IP rate limit blocks after limit
- spend ledger allows spend when under cap

### `src/lib/__tests__/report-store.test.ts` (1)
- `toPublicReport` strips `email` and `companyName` (PII not exposed)

## Manual smoke (recommended before deploy)
- `/api/intake` with missing key returns fallback + inferred markers.
- Save report creates `/r/[id]` link; public page shows no email/company.
- OG image renders at `/r/[id]/opengraph-image`.
- Mobile layout check + Lighthouse on deployed URL (target >=85/90/90).