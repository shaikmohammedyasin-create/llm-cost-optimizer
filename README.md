# Squeeze — LLM Cost Optimizer

Deterministic LLM workload cost optimizer built for the Meterline / Credex Round-1 build sprint. It models baseline vs optimized monthly spend using explicit, sourced levers (model downgrade, routing, prompt caching, batch, and a labeled Meterline flat-discount assumption). **No LLM is used for cost math.**

## Screenshots

| Landing & estimate (desktop 1440px) | Calculator (desktop 1440px) | Calculator (mobile 375px) |
| --- | --- | --- |
| ![Landing and estimate, desktop](public/screenshots/home-desktop.png) | ![Calculator, desktop](public/screenshots/results-desktop.png) | ![Calculator, mobile](public/screenshots/results-mobile.png) |

Screenshots are captured from the live app at the documented viewport sizes (default sample workload). They live in `public/screenshots/`.

## Demo & live app

- **Demo video:** https://drive.google.com/file/d/1rhMcNwFLtw-cNtGwNlZfiOM_Ozq7RWGm/view?usp=sharing (76s screen recording: plain-English intake → results → levers → share link; captions burned in, public on Google Drive)
- **Live URL:** https://llm-cost-optimizer-flame.vercel.app (Vercel; Supabase persistence, Resend email, and Groq intake verified live)

## Status (2026-12-23)

- [x] Next.js 16 + TypeScript strict + Tailwind scaffold
- [x] Verified pricing registry (OpenAI/Anthropic/Google/Mistral/DeepSeek/Groq; unsupported batch/cache marked no-op where not verified)
- [x] Deterministic integer-cents cost engine + reconciliation invariant (`baseline - sum(levers) === optimised`)
- [x] Zod schemas (workload input + LLM intake output with inferred/stated provenance)
- [x] `/api/intake` server-side LLM intake on Groq (`GROQ_API_KEY`, default `openai/gpt-oss-20b`; 1500 chars, 10s timeout, per-IP rate limit, $5/day spend cap, schema validation, one retry, manual fallback)
- [x] Calculator UI: plain-English intake + example chips, editable inferred-field review, multi-line workload form (6 providers), localStorage persistence
- [x] Results UI: baseline/optimized/annual savings, per-line breakdown + reason + top 3 options, Recharts lever chart, >$1000/mo Meterline CTA, <$50/mo honest message + price-drop signup, email capture only after results
- [x] `/api/reports` + `GET /api/reports/[id]` + shareable `/r/[id]` (PII stripped) + root and per-report OG images
- [x] Supabase/Postgres persistence live with safe local fallback when DB env is unset; Resend email verified live
- [x] Security hardening: HSTS + nosniff/frame/referrer/permissions headers, robots/sitemap, per-IP rate limits, UUID guards, server-only secrets
- [x] CI workflow (lint + typecheck + test + build)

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
- `/opengraph-image` — landing social card
- `/r/[id]/opengraph-image` — dynamic OG image
- `POST /api/intake` — plain-English intake -> Zod-validated structured workload (Groq, server-side only) or safe fallback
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

1. **No LLM in the cost math.** All spend numbers come from the deterministic integer-cents engine; the Groq-backed `/api/intake` endpoint only parses the plain-English description server-side (the UI also has an instant local parser).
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