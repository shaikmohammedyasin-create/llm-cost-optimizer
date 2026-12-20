# Unit Economics (Draft)

## Assumptions (explicit)

- Free public calculator; no login.
- LLM cost only for optional plain-English intake (gpt-4o-mini class). Cost math is deterministic/local.
- Infra: free/low-cost tier (Vercel + managed Postgres/Supabase/Resend free tiers) during MVP.

## Per-report cost estimate

| Item | Assumption | Est. cost/report |
|---|---:|---:|
| LLM intake (optional) | ~1k input + 300 output tokens, gpt-4o-mini-class ~$0.15/$0.60 per MTok | ~$0.00033 |
| DB write/read | small row + 2 reads | ~$0.0001 (free tier amortized) |
| Email (optional) | only on explicit user action | ~$0.0005 |
| Hosting/compute | serverless invocations | ~$0.0005 |
| **Total variable** | intake + save + share (no email) | **~$0.001/report** |

## Safety bound

- Hard cap: **$5/day** global LLM spend. At ~$0.00033/intake, cap allows ~15,000 intake calls/day max before fallback to manual form.
- Per-IP rate limit + 1500-char max + 10s timeout.

## Revenue / value hypothesis

- Primary: lead-gen for Meterline committed-capacity/optimization services for workloads >$1000/mo.
- Secondary: sponsor/affiliate links to observability/cost tools (later, clearly disclosed).

## Break-even logic

- If 1% of 1,000 monthly reports are >$1000/mo and 10% of those become qualified leads (1 lead), CAC is ~$1 infra + outreach time. A single consulting/commit deal covers MVP costs.

## Sensitivities

- Abuse/spam can raise LLM cost (controlled by cap/rate limit).
- Pricing-source maintenance is ongoing labor (mitigate with sync script + source stamps).
- If intake is disabled, variable cost near zero.
