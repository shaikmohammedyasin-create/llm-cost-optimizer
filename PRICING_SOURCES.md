# Pricing Sources

> All prices are per 1M tokens, checked 2026-12-20. Engine uses integer cents/MTok; sub-cent rates round UP (documented policy). Unverified entries are labeled and must not be treated as official.

## OpenAI

- gpt-6.3-astra (flagship): input $8.00 / output $40.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- gpt-6.2-sol (mid): input $2.00 / output $10.00 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- gpt-6-luna (smallest): input $0.10 / output $0.50 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- Prompt caching (read): gpt-6.3-astra $0.40, gpt-6.2-sol $0.10 (derived proportionally), gpt-6-luna $0.01 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- Prompt caching (write, advisory/excluded from lever): gpt-6.3-astra $10.00 (30-min) / $20.00 (12-hr); gpt-6.2-sol $2.50/$5.00; gpt-6-luna $0.125/$0.25 per 1M tokens — https://platform.openai.com/docs/pricing — checked 2026-12-20
- Batch pricing: 50% discount on input+output (Batch API) — https://platform.openai.com/docs/pricing — checked 2026-12-20
- Notes: Long context (>272K input tokens) uses 2× short-context rates (documented; engine uses short-context rates). Regional/FedRAMP/Private Inference surcharges not modeled.

## Anthropic

- claude-fable-5-2 (flagship): input $8.00 / output $40.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- claude-sonnet-5-5 (mid): input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- claude-haiku-5-5 (smallest, ≤100K prompt): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Prompt caching (read): Fable 5.2 $0.20, Sonnet 5.5 $0.10, Haiku 5.5 $0.01 (≤100K) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Prompt caching (write, advisory/excluded from lever): Fable 5.2 $10.00, Sonnet 5.5 $2.50, Haiku 5.5 $0.125 (≤100K) per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-20
- Batch pricing: 50% discount for asynchronous Batch service tier — https://www.anthropic.com/pricing — checked 2026-12-20
- Notes: Haiku 5.5 prompts >100K cost $0.50/$2.50 (input/output) with cache read $0.05/write $0.625 (documented footnote; engine models ≤100K tier). US-only 1.1× and fast-mode 2× not modeled.

## Google Gemini

- gemini-4-carbon (flagship): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- gemini-3.8-flash (mid): input $0.75 / output $3.75 per 1M tokens (through 2026-12-31; $1.50/$7.50 from 2027-01-01) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- gemini-3.5-flash-lite (smallest): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (read): Carbon $0.20, 3.8 Flash $0.075, 3.5 Flash-Lite $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Prompt caching (write): implicit only for Gemini 4 (no separate write price listed); 2027-01-12 warning: Gemini 4 writes bill at 1.25× base input — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Batch pricing: 50% cost reduction (Batch API) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-20
- Notes: Storage fees for explicit caching not modeled. Engine uses current (pre-2027-01-01) rates.

## Mistral

- mistral-frontier (flagship): UNVERIFIED — placeholder input $2.00 / output $6.00 per 1M tokens — https://mistral.ai/ (pricing page not machine-readable via webfetch on 2026-12-20) — checked 2026-12-20
- mistral-medium (mid): UNVERIFIED — placeholder input $0.40 / output $2.00 per 1M tokens — https://mistral.ai/ — checked 2026-12-20
- mistral-small (smallest): UNVERIFIED — placeholder input $0.10 / output $0.30 per 1M tokens — https://mistral.ai/ — checked 2026-12-20
- Prompt caching: UNVERIFIED — no verified read/write pricing; engine treats as no-op.
- Batch pricing: UNVERIFIED — no verified batch pricing; engine treats as no-op.

## DeepSeek

- deepseek-v4-pro (flagship): input $1.32 / output $3.96 per 1M tokens (peak hours cache-miss rates) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- deepseek-flash (mid): input $0.30 / output $1.20 per 1M tokens (peak hours cache-miss rates) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- deepseek-v4-mini (smallest): UNVERIFIED — pricing page lists only two models; placeholder input $0.14 / output $0.28 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Prompt caching (read): v4-pro $0.044, flash $0.006 per 1M tokens (peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-20
- Prompt caching (write): UNVERIFIED — no cache-write price listed.
- Batch pricing: UNVERIFIED — no batch pricing listed.
- Notes: Peak hours 01:00–04:00 and 06:00–10:00 UTC Mon–Fri (excl. Chinese public holidays); off-peak is 50% lower. Engine uses peak rates (conservative).

## Groq

- groq-frontier (flagship): UNVERIFIED — placeholder input $2.00 / output $8.00 per 1M tokens — https://groq.com/pricing (no machine-readable pricing table via webfetch on 2026-12-20) — checked 2026-12-20
- groq-balanced (mid): UNVERIFIED — placeholder input $0.30 / output $1.00 per 1M tokens — https://groq.com/pricing — checked 2026-12-20
- groq-instant (smallest): UNVERIFIED — placeholder input $0.05 / output $0.10 per 1M tokens — https://groq.com/pricing — checked 2026-12-20
- Prompt caching: UNVERIFIED — no verified prompt-caching pricing; engine treats as no-op.
- Batch pricing: UNVERIFIED — no verified batch pricing; engine treats as no-op.

## Policy

- Never invent prices. If a source could not be verified, the registry entry and this file mark it `UNVERIFIED`.
- Rounding: sub-cent per-MTok rates are rounded UP to the nearest integer cent in `src/data/models.ts` (documented) to avoid understating cost.
- Cache-write costs are excluded from the caching lever (advisory only) because write amortization depends on TTL/hit patterns not captured by the v1 model.
