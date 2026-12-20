# Retro (Day 1 Draft)

> Status: Day 1 draft. Sections will be expanded to 150–400 words each after the sprint ends (Dec 24).

## 1) What shipped and why

Day 1 shipped the foundation: a deterministic integer-cents cost engine, verified pricing registry/docs, Zod schemas, tests, and CI scaffolding. The goal was to make the core math trustworthy before UI. Risk: UI/API not shipped yet; mitigated by locked engine contract and passing tests.

## 2) What broke / was hard

- Pricing pages were partially machine-unreadable (Mistral/Groq) and websearch was unavailable (402). I used webfetch only and marked UNVERIFIED rather than inventing numbers.
- The draft engine had correctness issues (double-counting/race residue/non-cascade attribution). Replaced with cascade-delta design and reconciliation tests.

## 3) What I’d do next with more time

- Add property-based/fuzz tests for random workloads.
- Add a pricing sync script with source snapshots.
- Build the full intake/API/UI and deploy with Lighthouse evidence.

## 4) What I learned

- Cost lever ordering must be explicit and non-overlapping; cascade deltas make the invariant structural.
- “Verified” must mean a real source URL + checked date; unknowns should be visible.

## 5) Evidence

- Tests: 18 passing (`npm test`).
- Typecheck/lint: passing.
- Key files: `src/lib/cost-engine.ts`, `src/data/models.ts`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`.
