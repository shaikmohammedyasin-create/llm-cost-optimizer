# Squeeze — LLM Cost Optimizer

Deterministic LLM workload cost optimizer built for the Meterline / Credex Round-1 build sprint. It models baseline vs optimized monthly spend using explicit, sourced levers (model downgrade, routing, prompt caching, batch, and a labeled Meterline flat-discount assumption). **No LLM is used for cost math.**

## Screenshots

| Landing (desktop 1440px) | Results (desktop 1440px) | Results (mobile 375px) |
| --- | --- | --- |
| ![Landing, desktop](public/screenshots/home-desktop.png) | ![Results, desktop](public/screenshots/results-desktop.png) | ![Results, mobile](public/screenshots/results-mobile.png) |

Screenshots are captured from the running app (`npm run dev`) with a seeded two-line workload (support bot + RAG assistant), all levers on, and a 10% Meterline discount. They live in `public/screenshots/` and are re-rendered from real DOM state — no mocked panels.

## Demo & live app

- **Demo video:** _link to be added before submission — screen recording of plain-English intake → results → share-link flow._
- **Live URL:** https://llm-cost-optimizer-flame.vercel.app (Vercel app; Supabase wiring pending keys - reports use the ephemeral fallback until then)

## What works now (2026-12-20)

- [x] Next.js 16 + TypeScript strict + Tailwind scaffold
- [x] Verified pricing registry (OpenAI/Anthropic/Google/Mistral/DeepSeek/Groq; unsupported batch/cache marked no-op where not verified)
- [x] Deterministic integer-cents cost engine + reconciliation invariant (`baseline - sum(levers) === optimised`)
- [x] Zod schemas (workload input + LLM intake output with inferred/stated provenance)
- [x] `/api/intake` server-side LLM intake (1500 chars, 10s timeout, per-IP rate limit, $5/day spend cap, schema validation, manual fallback)
- [x] Calculator UI: plain-English intake + example chips, editable inferred-field review, multi-line workload form (6 providers), localStorage persistence
- [x] Results UI: baseline/optimized/annual savings, per-line breakdown + reason + top 3 options, Recharts lever chart, >$1000/mo Meterline CTA, <$50/mo honest message + price-drop signup, email capture only after results
- [x] `/api/reports` + `GET /api/reports/[id]` + shareable `/r/[id]` (PII stripped) + OG image route
- [x] Supabase/Postgres adapter with safe local `.data/` fallback when DB env unset; Resend email env-gated
- [x] CI workflow (lint + typecheck + test)

## Quick start

```bash
npm install
cp .env.example .env.local   # optional; app works without keys
npm run dev
```

## Quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build -- --webpack
```

## Routes

- `/` — landing + calculator/results
- `/r/[id]` — shareable public report (no email/company name)
- `/r/[id]/opengraph-image` — dynamic OG image
- `POST /api/intake` — plain-English intake -> Zod-validated structured workload (LLM server-side only) or safe fallback
- `POST /api/reports` — compute + persist report + optional Resend email
- `GET /api/reports/[id]` — fetch public report (PII stripped)

## Key docs

- `PRICING_SOURCES.md` — per-model pricing with source URL + `checked 2026-12-20` stamps.
- `MODEL_TIERS.md` — flagship/mid/smallest tier mapping (6 providers).
- `TESTS.md` — test inventory and commands.
- `ARCHITECTURE.md` — engine/API/storage design.
- `PROMPTS.md` — intake prompt + failure/fallback log.
- `BUILD_LOG.md` / `DEVLOG.md` — dated build log.

## Engine design (locked)

- Integer cents only; `Math.round` on token-price multiplication.
- Fixed non-overlapping lever order: `downgrade → routing (easyShare) → caching (input, read rate) → batch (clamped, total-traffic basis) → Meterline flat discount (labeled assumption)`.
- Cascade deltas: each lever saves against the running post-previous-lever cost, so `baseline - sum(levers) === optimised` holds exactly.
- Meterline discount applied once at workload level (not per line) to avoid double counting.
- Caching/batch no-op when a provider lacks verified support; unknown model is lenient no-op (strict mode throws).

## Environment

See `.env.example`. The app must run with AI/DB/email turned off (manual form + local fallback); keys are server-only when used.

## Five key decisions

1. **No LLM in the cost math.** All spend numbers come from the deterministic integer-cents engine; the LLM only parses the plain-English intake description server-side.
2. **Fixed, non-overlapping lever cascade.** `downgrade → routing → caching → batch → Meterline discount`, each lever saving against the post-previous-lever cost, so reconciliation holds by construction.
3. **Meterline discount is a labeled assumption, not a verified rate.** Applied once at workload level; per-line `meterlineCents` stays 0 to avoid double counting.
4. **Unverified capabilities stay no-op.** Groq cache/batch discounts are `null` until the providers publish verified rates — the engine never guesses pricing.
5. **PII stripped at the store boundary.** `toPublicReport` removes `email`, `companyName`, `role`, `monthlySpendBand` before anything reaches the API JSON, SSR HTML, or share page.

## Attribution & inspiration

- **LiteLLM** — provider/model registry and pricing-table patterns.
- **Portkey** — routing, caching, and batch-savings optimization concepts.
- **Helicone** — LLM spend observability and per-feature cost breakdown presentation.
- **OpenRouter** — cross-provider pricing aggregation approach.
- **TokenTally** — token-level cost accounting.

## License / submission

Internship assignment artifact (Credex/Meterline Round 1). No secrets committed.