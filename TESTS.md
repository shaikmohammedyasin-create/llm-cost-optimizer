# Tests

## Command

```bash
npm test
```

## Other checks

```bash
npm run lint
npm run typecheck
```

## Test files

| File | Covers |
|---|---|
| `src/lib/__tests__/cost-engine.test.ts` | Deterministic cost engine (14 tests): integer-cent formatting; reconciliation invariant (`baseline - sum(levers) === optimised`) at line + workload level; cascade-delta no-double-counting (routing + downgrade); meterline applied once at workload level (line meterline = 0); caching only on non-routed post-downgrade input; batch clamp (`easyShare + batch <= 100`, total-traffic basis); downgrade no-op at smallest tier; cache/batch no-op when provider lacks support; 100% cache hit; 0% batch; small workload (<$50/mo) integer math; large multi-line workload (>$1000/mo) totals; unknown model lenient no-op; unknown model strict throws `CostEngineError`. |
| `src/lib/__tests__/schemas.test.ts` | Zod validation (4 tests): valid LLM intake JSON passes with per-field `inferred`/`stated` provenance; malformed/hallucinated/out-of-range values fail; missing required fields fail (fallback trigger case); workload-line input enforces integer token counts and 0–100 percentages. |

## Notes

- Runner: Vitest (`vitest run`), configured via `vitest.config.mts` with `@` alias.
- The engine contains no LLM calls and uses integer cents only (no floating-point pricing path).
- CI runs lint + typecheck + test on push/PR (`.github/workflows/ci.yml`).
