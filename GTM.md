# GTM (Draft)

## Target user

Small/mid product teams and indie founders running LLM features (support bots, RAG, extraction, summarization) who can see total API spend but not which lever will actually reduce it safely.

## Core problem

Teams know "LLM is expensive" but lack a trustworthy, assumption-explicit breakdown. Existing calculators often hide math, mix levers incorrectly, or ignore caching/batch/routing realities.

## Positioning

Squeeze is a transparent LLM cost optimizer: deterministic math, sourced pricing, explicit assumptions, and actionable levers. Not a dashboard that needs billing access; a fast planning/decision tool.

## Distribution (first 2 weeks)

1. **Product Hunt / X / LinkedIn launch**: "Show your LLM bill where the savings actually come from" with shareable OG savings card.
2. **Developer communities**: HN, Reddit r/LocalLLaMA+r/MachineLearning+founder Slack/Discords; post a real worked example (support bot + tagging).
3. **SEO/content**: pages/posts for "LLM cost calculator", "prompt caching savings", "batch API savings", "GPT vs Claude cost".
4. **Founder outreach**: use interview contacts; offer to review their workload and generate a report.
5. **Meterline CTA**: for >$1000/mo workloads, offer committed-capacity review (labeled assumption in app).

## Activation

- Land on calculator -> paste workload or manual entry -> see baseline/optimized/savings + lever chart in one pass.
- No login. Email only after value (save/share report).

## Retention loop

- Price-drop / pricing-change watchlist signup (for <$50/mo or any user).
- Re-run report when models/pricing change; shareable report links.

## First-30-day success metrics

- Activation: >=50% of sessions that open the calculator reach a completed result (baseline + levers visible) within 3 minutes.
- Value moment: >=20% of completed results are shared or trigger post-results email capture.
- Lead quality: >=5 Meterline-qualified workloads (>$1,000/mo baseline) per week from share links + founder outreach.
- Cost guardrail: LLM intake spend stays under the $5/day hard cap on >=95% of active days; fallback fires without user-visible errors or env-var leakage.
- Trust: zero unexplained pricing changes; every registry entry carries a source URL + checked date.

## Risks

- Pricing changes frequently (mitigate with source stamps + refresh script).
- Trust risk (mitigate with visible assumptions and reconciliation tests).
- LLM intake cost/abuse (mitigate with hard $5/day cap + fallback).
