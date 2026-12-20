# Prompts

## Intake structuring prompt (server-side only)

Used by `POST /api/intake` (`src/lib/intake-runner.ts`) when `OPENAI_API_KEY` is set.

System prompt (summary):
- Extract LLM workload lines from plain English.
- Return ONLY JSON matching the Zod schema.
- For each field emit `sources.<field> = "stated" | "inferred"`.
- Use only known model IDs from the registry; if uncertain pick closest mid-tier and mark inferred.
- Convert requests/day + avg tokens into monthly tokens (30 days) when needed; mark inferred.
- Never invent prices. Never include extra fields.

Safety/controls:
- Max input: 1500 chars.
- Timeout: 10s.
- Per-IP rate limit (in-memory).
- Global daily spend cap: $5/day (`os.tmpdir()/squeeze-llm-spend-ledger.json`).
- Output validated with Zod; invalid JSON or schema mismatch => safe local fallback.

## Fallback behavior
- Missing key, timeout, rate limit, spend cap, non-200, invalid JSON, or schema-invalid output => deterministic local fallback (`fallbackIntake`).
- Fallback marks uncertain values as inferred and asks user to review before calculation.
- Cost math never uses LLM.

## Failure log
- 2026-12-20: No production LLM calls executed in this environment (no `OPENAI_API_KEY`). Fallback path verified by automated tests.