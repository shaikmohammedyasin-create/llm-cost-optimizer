# Model Tiers

> Quality tiers group models by task fit (not by vendor marketing). Use tiers to pick the cheapest model that still meets the task's quality bar. Source pricing: see `PRICING_SOURCES.md` (checked 2026-12-20).

## Tier definitions

| Tier | When to use | Risk if misused |
|---|---|---|
| **Flagship** | Hard reasoning, novel code generation, high-stakes extraction, multi-step agentic work, long-context synthesis where mistakes are expensive. | Overpaying when a smaller model would pass evals. |
| **Mid** | Everyday chat/support, structured extraction, summarization, routine coding assists, RAG answers with good context. Good default after eval. | Quality slips on edge-case reasoning; monitor with evals. |
| **Smallest** | Classification, tagging, routing, short rewrites, high-volume/low-risk batch jobs, canary/easy-share traffic. | Hallucination/format drift on complex tasks; gate with routing + evals. |

## Registry (6 providers; 17 verified/active models)

| Provider | Flagship | Mid | Smallest | Cache read | Batch | Verified |
|---|---|---|---|---|---|---|
| OpenAI | `gpt-6.3-astra` ($8.00/$40.00) | `gpt-6.2-sol` ($2.00/$10.00) | `gpt-6-luna` ($0.10/$0.50) | Yes | 50% | Yes |
| Anthropic | `claude-fable-5-2` ($8.00/$40.00) | `claude-sonnet-5-5` ($2.00/$10.00) | `claude-haiku-5-5` ($0.10/$0.50) | Yes | 50% | Yes |
| Google | `gemini-4-carbon` ($4.00/$20.00) | `gemini-3.8-flash` ($0.75/$3.75) | `gemini-3.5-flash-lite` ($0.30/$2.50) | Yes | 50% | Yes |
| Mistral | `mistral-large-4` ($0.70/$2.10, cache $0.07) | `mistral-5-flash` ($0.21/$0.60, cache $0.025) | `ministral-3-3b` ($0.10/$0.10) | Read (Large/Flash) | No (not shown) | Yes |
| DeepSeek | `deepseek-v4-pro` ($1.32/$3.96 peak, hit $0.044) | `deepseek-flash` ($0.30/$1.20 peak, hit $0.006) | *(none listed on official page)* | Read only | No (not listed) | Partial (2 models) |
| Groq | `llama-3.3-70b-versatile` ($0.59/$0.79) | `gpt-oss-120b` ($0.33/$0.71) | `llama-3.1-8b-instant` ($0.05/$0.08) | Not confirmed | Not confirmed | Pricing verified |

## How the engine uses tiers

- **Downgrade**: moves non-routed traffic down one tier within the same provider (`flagship→mid→smallest`). No-op at smallest or when no lower tier exists.
- **Routing**: moves the `easySharePct` slice to the provider's smallest tier model (no-op if none).
- **Caching**: applies cache-read pricing to the cache-hit portion of non-routed input on the post-downgrade model (no-op where cache-read is unavailable).
- **Batch**: applies provider batch discount to the batch-eligible non-routed slice (total-traffic basis; clamped so easy+batch <= 100%).
- **Meterline discount**: labeled assumption applied once at workload level after line levers.

## Decision rule (practical)

1. Start at **mid** for a new workload.
2. Run evals; if quality passes, route easy share to **smallest**.
3. Escalate only failing slices to **flagship**.
4. Re-check when provider pricing/models change (see `checked` dates).
