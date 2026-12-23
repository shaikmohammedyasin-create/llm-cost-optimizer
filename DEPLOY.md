# Deploy guide â€” Squeeze

This repo deploys as one Vercel app plus two external services it talks to at
runtime: a Supabase Postgres project (report storage) and Resend
(transactional email). Groq is optional and only powers the plain-English
intake parser; without it the manual form still works.

The app degrades gracefully when any service is missing, so you can ship the
Vercel app first and wire up the backends incrementally:

| Missing config | Runtime behavior |
| :--- | :--- |
| `SUPABASE_SERVICE_ROLE_KEY` or `NEXT_PUBLIC_SUPABASE_URL` | Reports fall back to a local `.data/reports.json` (dev only; do not rely on it in production). |
| `GROQ_API_KEY` | Intake uses the manual multi-line form fallback; no LLM parsing. |
| `RESEND_API_KEY` | No confirmation email is sent; share links still resolve. |

---

## Prerequisites

- A [Vercel](https://vercel.com) account with the Git repo connected.
- A [Supabase](https://supabase.com) project (free tier is fine).
- A [Groq](https://console.groq.com) API key with a spend limit you can
  live with (intake is capped, see below).
- A [Resend](https://resend.com) account with one verified sender domain.
- Node 20+ locally for the pre-deploy checks below.

Run the local gate before pushing:

```bash
npm ci
npm run test        # vitest, all suites
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run build       # next build
```

The CI workflow (`.github/workflows/ci.yml`) runs the same `lint`,
`typecheck`, and `test` steps on every push to `main`, so a red build here is
a red deploy there.

---

## 1. Supabase (report storage)

1. Create a project in the Supabase dashboard and copy its **Project URL**
   and keys (Settings â†’ API).
2. Open **SQL Editor** and run the whole file
   [`supabase/schema.sql`](supabase/schema.sql). It:
   - creates `public.reports` (uuid PK, `workload`/`result` jsonb, PII text
     columns), and
   - enables row level security on the table with **no grant policies**.
3. Security posture: with RLS on and zero policies, the `anon` and
   `authenticated` keys are **denied** by default, so the database is not
   directly readable from a browser. The app's server API reads/writes using
   the `service_role` key, which bypasses RLS. PII is stripped at the store
   boundary (`toPublicReport` in `src/lib/report-store.ts`) before anything
   reaches the public share page, so the service-role write path is the only
   way data ever enters the table.
4. Collect three values for Vercel:

   | Value | Env var |
   | :--- | :--- |
   | Project URL | `NEXT_PUBLIC_SUPABASE_URL` |
   | `anon` key (public, may be exposed to the browser) | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
   | `service_role` key (**server only â€” never ship to the client**) | `SUPABASE_SERVICE_ROLE_KEY` |

   `report-store.ts` enables the Supabase path only when both
   `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are set.
   Keep `service_role` out of any `NEXT_PUBLIC_*` variable.

---

## 2. Groq (intake parser, optional)

1. Create an API key at console.groq.com.
2. Set a **hard spend limit** on the key (billing â†’ limits). On top of that,
   the intake runner enforces a per-day USD cap in code.

   | Env var | Default | Notes |
   | :--- | :--- | :--- |
   | `GROQ_API_KEY` | â€” | Leave unset to run with the manual form fallback. |
   | `GROQ_INTAKE_MODEL` | `llama-3.3-70b-versatile` | Intake only; keep it a cheap, small model. |
   | `INTAKE_DAILY_SPEND_CAP_USD` | `5` | Daily LLM spend ceiling; the ledger blocks calls once reached. |

---

## 3. Resend (transactional email, optional)

1. Verify a domain in Resend (e.g. `app.squeeze.dev`).
2. Create an API key scoped to that domain.

   | Env var | Notes |
   | :--- | :--- |
   | `RESEND_API_KEY` | Server only. |
   | `EMAIL_FROM` | From header, e.g. `Squeeze <reports@app.squeeze.dev>`. Defaults to `onboarding@resend.dev` if unset. |

---

## 4. Vercel

1. In Vercel, **New Project â†’ Import** the Git repo. Framework preset:
   **Next.js** (auto-detected). Build command and output path use the
   framework defaults; no overrides needed.
2. Go to **Settings â†’ Environment Variables** and add every variable from the
   table below for `Production`, `Preview`, and `Development` as needed.
   Mark `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `GROQ_API_KEY`
   as secrets (mask their values).
3. Deploy. Vercel builds with `next build` and runs CI on the same repo.
4. After the first production deploy, copy the live URL into
   `NEXT_PUBLIC_APP_URL` (Environment Variables) and **redeploy** so share
   links and OG image URLs point at the live host rather than
   `localhost:3000`.
5. Post that live URL back into `README.md` ("Live URL" slot) and fill the
   "Demo video" slot with a screen recording of intake â†’ results â†’ share.

---

## Environment variable reference

Complete list, matching `.env.example`. "Required" means required for that
feature; the app boots without any of them.

| Variable | Required for | Public? |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase report storage | yes (public) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase (public key) | yes (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase read/write | **no (server only)** |
| `GROQ_API_KEY` | LLM intake parsing | **no (server only)** |
| `GROQ_INTAKE_MODEL` | intake model selection | no |
| `INTAKE_DAILY_SPEND_CAP_USD` | intake spend cap | no |
| `RESEND_API_KEY` | share-confirmation email | **no (server only)** |
| `EMAIL_FROM` | email From header | no |
| `NEXT_PUBLIC_APP_URL` | share links + OG image base | yes (public) |

---

## Verification after deploy

- [ ] `GET /` renders the intake form; no env var names appear in the page or
      source.
- [ ] Submit a workload â†’ results render; the share link (`/r/[id]`) opens and
      contains **no** `email`, `companyName`, `role`, or `monthlySpendBand`.
- [ ] In Supabase, a new row exists in `public.reports` for the share.
- [ ] With Supabase configured, hitting `/rest/v1/reports` with only the anon
      key returns a forbidden/RLS error (no public read).
- [ ] Lighthouse on `/` and the share page: performance, accessibility, and
      best practices â‰¥ 90.
- [ ] If Resend is configured, a confirmation email is delivered; if not, the
      share page still works and no 5xx is thrown.

## Security notes

- Never commit `.env*` or paste keys into the repo. `.env.example` holds
  empty placeholders only.
- `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `GROQ_API_KEY` must
  stay in server-only env vars (no `NEXT_PUBLIC_` prefix) so they never leak
  into the client bundle.
- The `service_role` key is a bypass of RLS â€” treat it as equivalent to a DB
  root credential and rotate it if it is ever exposed.
