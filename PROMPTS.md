# Prompts (AI Intake)

> Status: Day 1 draft. No LLM intake endpoint shipped yet. This documents the planned contract and initial prompt design for Day 2.

## Design goals

- LLM is used **only** to structure plain-English workload descriptions into JSON. It never computes costs.
- Output must be Zod-valid (`IntakeResponseSchema` in `src/lib/schemas.ts`).
- Every field is marked `inferred` or `stated`.
- App works with AI turned off (manual form fallback).

## Planned system prompt (v1 draft)

```text
You extract LLM workload lines into strict JSON. Do not calculate prices.
Return ONLY JSON matching the schema.
For each field set sources.<field> to "stated" if the user explicitly gave it, else "inferred".
Use conservative defaults when inferred: inputTokensPerMonth=1000000, outputTokensPerMonth=200000, cacheHitRatePct=0, easySharePct=0, batchSharePct=0.
Map model mentions to known modelId values when possible; otherwise infer the closest provider flagship and mark modelId inferred.
Never invent pricing. Never include markdown.
```

## Planned user prompt template

```text
Convert this workload description into JSON.

Known model IDs: <registry ids>
Schema: { "lines":[{"line":{label,modelId,inputTokensPerMonth,outputTokensPerMonth,cacheHitRatePct,easySharePct,batchSharePct},"sources":{...stated|inferred...}}], "notes":[...] }

Description:
"""
{{user_text}}
"""
```

## Validation / fallback

- Parse JSON; validate with `IntakeResponseSchema`.
- On invalid JSON, schema failure, timeout, rate limit, or spend-cap hit: return structured fallback signal; UI opens manual form with message.
- Log prompt/version and failure reason (no secrets, no raw PII beyond necessary request handling).

## Failed attempts / iterations

- None yet (endpoint not implemented). Will record real failures here during Day 2.
