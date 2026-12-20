# Architecture

## Overview (Day 1 draft)

Squeeze is a Next.js (App Router) TypeScript app that estimates LLM workload cost and shows deterministic savings from explicit levers.

```mermaid
flowchart LR
  U[User] --> UI[Next.js UI]
  UI -->|manual workload| CE[Deterministic Cost Engine]
  UI -->|plain English| INTAKE[POST /api/intake\nserver-only LLM]
  INTAKE -->|Zod-validated JSON\ninferred/stated markers| UI
  CE --> RES[Results + lever breakdown]
  RES --> SAVE[POST /api/reports]
  SAVE --> DB[(DB / fallback store)]
  SAVE --> EMAIL[Transactional email optional]
  DB --> SHARE[GET /api/reports/:id\nGET /r/:id public-safe]
  SHARE --> OG[next/og share image]
```

## Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript strict, Tailwind v4, shadcn/ui (planned), Recharts (planned).
- **Validation:** Zod (shared input/output schemas).
- **Cost engine:** Pure TS (`src/lib/cost-engine.ts`), integer cents only, no LLM.
- **API (planned Day 2):** `/api/intake` (LLM structuring only), `/api/reports` (persist), `/api/reports/[id]`.
- **DB:** Supabase/Postgres preferred; safe in-memory/JSON fallback when unconfigured.
- **Email:** Resend optional.
- **Deploy:** Vercel/Cloudflare Pages (planned).

## Data flow

1. User enters workload lines manually or via plain-English intake.
2. Intake (when enabled) calls LLM server-side, returns Zod-validated JSON with per-field `inferred|stated`; UI requires review before calc.
3. Engine computes baseline + lever savings deterministically.
4. Report can be saved; public share route strips PII (email/company).
5. OG image renders savings card for `/r/:id`.

## Cost/latency bounds

- LLM used only for intake structuring (not math). Max input 1500 chars, 10s timeout, per-IP rate limit, global $5/day spend ledger cap (hard stop with manual fallback).
- Engine runs locally in O(lines) with integer arithmetic.

## Scaling note (10k reports/day)

- Stateless app nodes; DB stores reports; rate-limit/spend counters in durable store (Redis/Postgres) in production.
- Cache public report reads/OG images by report id; no PII in public payload.
- Queue/batch emails; keep intake LLM optional.

## Key decisions (Day 1)

- Integer cents + cascade deltas to guarantee `baseline - sum(levers) === optimised`.
- Meterline discount is a labeled assumption applied once at workload level.
- Unknown/unverified pricing is marked UNVERIFIED; no invented numbers.
