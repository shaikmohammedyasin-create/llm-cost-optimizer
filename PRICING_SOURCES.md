# Pricing Sources

> All prices are per 1M tokens, checked 2026-12-20. Engine uses integer cents/MTok; sub-cent rates round UP (documented policy). Unverified entries are labeled and must not be treated as official.

## OpenAI

- gpt-6.3-astra (flagship): input $8.00 / output $40.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- gpt-6.2-sol (mid): input $2.00 / output $10.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- gpt-6-luna (smallest): input $0.10 / output $0.50 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- Prompt caching (read): gpt-6.3-astra $0.40, gpt-6.2-sol $0.10 (derived proportionally), gpt-6-luna $0.01 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- Prompt caching (write, advisory/excluded from lever): gpt-6.3-astra $10.00 (30-min) / $20.00 (12-hr); gpt-6.2-sol $2.50/$5.00; gpt-6-luna $0.125/$0.25 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- Batch pricing: 50% discount on input+output (Batch API) — https://platform.openai.com/docs/pricing — checked 2026-12-20
- Notes: Long context (>272K input tokens) uses 2x short-context rates (documented; engine uses short-context rates). Regional/FedRAMP/Private Inference surcharges not modeled.

## Anthropic

- claude-fable-5-2 (flagship): input $8.00 / output $40.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- claude-sonnet-5-5 (mid): input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- claude-haiku-5-5 (smallest, <=100K prompt): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Prompt caching (read): Fable 5.2 $0.20, Sonnet 5.5 $0.10, Haiku 5.5 $0.01 (<=100K) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Prompt caching (write, advisory/excluded from lever): Fable 5.2 $10.00, Sonnet 5.5 $2.50, Haiku 5.5 $0.125 (<=100K) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Batch pricing: 50% discount for asynchronous Batch service tier — https://www.anthropic.com/pricing — checked 2026-12-20
- Notes: Haiku 5.5 prompts >100K cost $0.50/$2.50 (input/output) with cache read $0.05/write $0.625 (documented footnote; engine models <=100K tier). US-only 1.1x and fast-mode 2x not modeled.

## Google Gemini

- gemini-4-carbon (flagship): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- gemini-3.8-flash (mid): input $0.75 / output $3.75 per 1M tokens (through 2026-12-31; $1.50/$7.50 from 2027-01-01) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- gemini-3.5-flash-lite (smallest): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (read): Carbon $0.20, 3.8 Flash $0.075, 3.5 Flash-Lite $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (write): implicit only for Gemini 4 (no separate write price listed); 2027-01-12 warning: Gemini 4 writes bill at 1.25x base input — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Batch pricing: 50% cost reduction (Batch API) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Notes: Storage fees for explicit caching not modeled. Engine uses current (pre-2027-01-01) rates.

## Mistral

- mistral-large-4 (flagship): input $0.70 / output $2.10 per 1M tokens; cached input $0.07 — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
- mistral-5-flash (mid): input $0.21 / output $0.60 per 1M tokens; cached input $0.025 — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
- ministral-3-3b (smallest): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-20
- Prompt caching: read pricing verified on official page for Large 4 / 5 Flash; cache-write not listed as separate lever input (excluded).
- Batch pricing: no batch discount shown on official pricing page; engine treats as no-op (`batchDiscountPct: null`).

## DeepSeek

- deepseek-v4-pro (flagship, DeepSeek-V4-Pro-0813): input $1.32 / output $3.96 per 1M tokens (peak hours cache-miss); cache hit $0.044 — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- deepseek-flash (mid, DeepSeek-V4.1-Flash-1214): input $0.30 / output $1.20 per 1M tokens (peak hours cache-miss); cache hit $0.006 — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Smallest tier: official pricing page lists only 2 active models (no third model). `deepseek-v4-mini` removed from registry to avoid invented pricing.
- Prompt caching (read): verified (cache-hit prices above). Prompt caching (write): no cache-write price listed.
- Batch pricing: no batch pricing listed; engine treats as no-op.
- Notes: Peak hours 01:00–04:00 and 06:00–10:00 UTC Mon–Fri (excl. Chinese public holidays); off-peak is 50% lower (pro $0.66/$1.98, flash $0.15/$0.60, cache hit $0.022/$0.003). Engine uses peak rates (conservative).

## Groq

- llama-3.3-70b-versatile (flagship): input $0.59 / output $0.79 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-20
- gpt-oss-120b (mid): input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-20
- llama-3.1-8b-instant (smallest): input $0.05 / output $0.08 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-20
- Prompt caching: Groq docs describe prompt caching feature (https://console.groq.com/docs/prompt-caching) but pricing discount is not explicitly listed on the official models/pricing table; engine treats as no-op (`cacheReadCentsPerMtok: null`) until a verified discount is captured.
- Batch pricing: Groq batch API exists (https://console.groq.com/docs/batch) but batch discount is not explicitly confirmed on the official models/pricing table; engine treats as no-op (`batchDiscountPct: null`).
- Notes: Groq also offers gpt-oss-20b ($0.17/$0.36) as an alternative mid/small option; registry pins gpt-oss-120b for mid. If official page becomes insufficient, LiteLLM cross-check: https://models.litellm.ai/providers/groq.

## Policy

- Never invent prices. If a source could not be verified, the registry entry and this file mark it `UNVERIFIED`.
- Rounding: sub-cent per-MTok rates are rounded UP to the nearest integer cent in `src/data/models.ts` (documented) to avoid understating cost.
- Cache-write costs are excluded from the caching lever (advisory only) because write amortization depends on TTL/hit patterns not captured by the v1 model.
