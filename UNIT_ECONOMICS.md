# Unit Economics (Draft)

## Assumptions (explicit)

- Free public calculator; no login.
- LLM cost only for optional plain-English intake (small fast model class, e.g. openai/gpt-oss-20b). Cost math is deterministic/local.
- Infra: free/low-cost tier (Vercel + managed Postgres/Supabase/Resend free tiers) during MVP.

## Per-report cost estimate

| Item | Assumption | Est. cost/report |
|---|---:|---:|
| LLM intake (optional) | ~1k input + 300 output tokens, small fast model class ~$0.15/$0.60 per MTok | ~$0.00033 |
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

## Cost-per-1,000-reports rollup

- 1,000 reports x ~$0.001 total variable cost = **~$1.00** per 1,000 reports (hosting-dominated; intake is optional).
- Intake-only bound: 1,000 x $0.00033 = ~$0.33, which is ~7% of the $5/day hard cap, so the cap binds long before volume does.
- Fixed cost during MVP is ~$0 (free tiers); the real cost is pricing-sync labor and outreach time, not compute.

## Value per qualified lead

- A qualified lead is a >$1,000/mo baseline workload. Meterline's offer is committed capacity + optimization, so a plausible first deal is a ~$250 consulting sprint followed by >=$1,200/mo committed usage.
- At 1 lead per 1,000 reports, the infra cost to produce that lead is ~$1.00. The $250 sprint is 250x that; the first month of committed usage alone is 1,200x.
- Conclusion: a single qualified lead at this conversion rate (1 in 1,000 reports) is already worth 250x+ its variable cost; revenue is constrained by lead volume, not by variable cost.

## What we deliberately will not spend (MVP)

- No paid ads, no login/session infra, no second LLM tier: each costs more than it adds before the first ~100 leads.
- Marketing spend unlocks only when the share-link loop produces a stable leads/week North Star signal.

## Sensitivities

- Abuse/spam can raise LLM cost (controlled by cap/rate limit).
- Pricing-source maintenance is ongoing labor (mitigate with sync script + source stamps).
- If intake is disabled, variable cost near zero.
