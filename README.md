# Squeeze — LLM Cost Optimizer

Deterministic LLM workload cost optimizer built for the Meterline / Credex Round-1 build sprint. It models baseline vs optimized monthly spend using explicit, sourced levers (model downgrade, routing, prompt caching, batch, and a labeled Meterline flat-discount assumption). **No LLM is used for cost math.**

## Status (Day 1 — 2026-12-20)

- [x] Next.js 16 + TypeScript strict + Tailwind scaffold
- [x] Verified pricing research (OpenAI/Anthropic/Google/DeepSeek; Mistral/Groq marked UNVERIFIED)
- [x] Deterministic integer-cents cost engine + reconciliation invariant
- [x] Zod schemas (workload input + LLM intake output with inferred/stated provenance)
- [x] 18 Vitest tests passing (engine + schema validation)
- [x] CI workflow (lint + typecheck + test)
- [ ] Intake API (`POST /api/intake`, server-only LLM, $5/day cap) — Day 2
- [ ] Report persistence/share/OG/email — Day 2/3
- [ ] UI (calculator, charts, callouts) — Day 3
- [ ] Deploy + Lighthouse + real interviews — Day 4/5

## Quick start

```bash
npm install
npm run dev
```

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
```

## Key docs

- `PRICING_SOURCES.md` — per-model pricing with source URL + `checked 2026-12-20` stamps (UNVERIFIED where not confirmable).
- `MODEL_TIERS.md` — flagship/mid/smallest tier mapping (6 providers × 3 tiers).
- `TESTS.md` — test inventory and commands.
- `BUILD_LOG.md` — dated build log (Dec 18–24).
- `.plan/SPRINT.md` (workspace plan) — sprint checklist / decisions.
- `docs/outreach-drafts.md` — customer interview outreach drafts (real interviews required; no fabricated data).

## Engine design (locked)

- Integer cents only; `Math.round` on token-price multiplication.
- Fixed non-overlapping lever order: `downgrade → routing (easyShare) → caching (input, read rate) → batch (clamped, total-traffic basis) → Meterline flat discount (labeled assumption)`.
- Cascade deltas: each lever saves against the running post-previous-lever cost, so `baseline - sum(levers) === optimised` holds exactly.
- Meterline discount applied once at workload level (not per line) to avoid double counting.
- Caching/batch no-op when a provider lacks verified support; unknown model is lenient no-op (strict mode throws).

## Environment

See `.env.example`. The app must run with AI turned off (manual form fallback); LLM keys are server-only when used.

## License / submission

Internship assignment artifact (Credex/Meterline Round 1). No secrets committed.
